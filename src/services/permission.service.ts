import { AuditAction } from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'
import { ActivityLogService, type ActivityRequestContext } from '@/services/activity-log.service'

export type PermissionRoleDTO = {
  id: string
  name: string
  displayName: string
  panel: string
  isSystem: boolean
}

export type PermissionItemDTO = {
  id: string
  action: string
  subject: string
  key: string
  description: string | null
  isCore: boolean
  createdAt: string
  assignedRoles: PermissionRoleDTO[]
}

export type PermissionsOverviewDTO = {
  permissions: PermissionItemDTO[]
  roles: PermissionRoleDTO[]
  stats: {
    totalPermissions: number
    totalRoles: number
    assignedCount: number
    unassignedCount: number
    totalAssignments: number
  }
}

const CORE_PERMISSION_KEYS = new Set([
  'view:admin_dashboard',
  'view:trainer_dashboard',
  'view:participant_dashboard',
  'view:vendor_dashboard',
  'manage:users',
  'manage:roles'
])

function normalizeSlugToken(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
}

function toNull(val?: string | null): string | null {
  const clean = typeof val === 'string' ? val.trim() : ''

  return clean.length > 0 ? clean : null
}

async function resolveActorName(userId?: string | null): Promise<string> {
  if (!userId) return 'Administrator'
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { fullName: true, username: true, email: true }
  })

  return user?.fullName || user?.username || user?.email || 'Administrator'
}

export class PermissionService {
  static async listOverview(): Promise<PermissionsOverviewDTO> {
    const [rawPermissions, rawRoles] = await Promise.all([
      prisma.permission.findMany({
        orderBy: [{ subject: 'asc' }, { action: 'asc' }],
        include: {
          roles: {
            include: {
              role: {
                select: {
                  id: true,
                  name: true,
                  displayName: true,
                  panel: true,
                  isSystem: true,
                  isActive: true,
                  deletedAt: true
                }
              }
            }
          }
        }
      }),
      prisma.role.findMany({
        where: { isActive: true, deletedAt: null },
        orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
        select: {
          id: true,
          name: true,
          displayName: true,
          panel: true,
          isSystem: true
        }
      })
    ])

    const roles: PermissionRoleDTO[] = rawRoles.map(role => ({
      id: role.id,
      name: role.name,
      displayName: role.displayName,
      panel: String(role.panel),
      isSystem: role.isSystem
    }))

    let assignedCount = 0
    let unassignedCount = 0
    let totalAssignments = 0

    const permissions: PermissionItemDTO[] = rawPermissions.map(perm => {
      const assignedRoles: PermissionRoleDTO[] = perm.roles
        .filter(rp => rp.role && rp.role.isActive && !rp.role.deletedAt)
        .map(rp => ({
          id: rp.role.id,
          name: rp.role.name,
          displayName: rp.role.displayName,
          panel: String(rp.role.panel),
          isSystem: rp.role.isSystem
        }))
        .sort((a, b) => a.name.localeCompare(b.name))

      if (assignedRoles.length > 0) {
        assignedCount += 1
        totalAssignments += assignedRoles.length
      } else {
        unassignedCount += 1
      }

      const key = `${perm.action}:${perm.subject}`

      return {
        id: perm.id,
        action: perm.action,
        subject: perm.subject,
        key,
        description: perm.description ?? null,
        isCore: CORE_PERMISSION_KEYS.has(key),
        createdAt: perm.createdAt.toISOString(),
        assignedRoles
      }
    })

    return {
      permissions,
      roles,
      stats: {
        totalPermissions: permissions.length,
        totalRoles: roles.length,
        assignedCount,
        unassignedCount,
        totalAssignments
      }
    }
  }

  static async createPermission(
    input: {
      action: string
      subject: string
      description?: string | null
      roleIds?: string[]
    },
    actorUserId?: string | null,
    reqCtx?: ActivityRequestContext
  ) {
    const action = normalizeSlugToken(input.action)
    const subject = normalizeSlugToken(input.subject)
    const description = toNull(input.description)

    if (!action || action.length < 2) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Aksi (action) wajib diisi minimal 2 huruf/angka (contoh: view, manage, create).'
      }
    }

    if (!subject || subject.length < 2) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Subjek / modul wajib diisi minimal 2 huruf/angka (contoh: trainings, reports).'
      }
    }

    const existing = await prisma.permission.findUnique({
      where: { action_subject: { action, subject } },
      select: { id: true }
    })

    if (existing) {
      return {
        success: false as const,
        statusCode: 409,
        message: `Hak akses "${action}:${subject}" sudah terdaftar di database.`
      }
    }

    const validRoleIds = Array.isArray(input.roleIds)
      ? Array.from(new Set(input.roleIds.filter(id => typeof id === 'string' && id.trim().length > 0)))
      : []

    const created = await prisma.$transaction(async tx => {
      const perm = await tx.permission.create({
        data: {
          action,
          subject,
          description
        }
      })

      if (validRoleIds.length > 0) {
        await tx.rolePermission.createMany({
          data: validRoleIds.map(roleId => ({
            roleId,
            permissionId: perm.id,
            assignedById: actorUserId ?? null
          })),
          skipDuplicates: true
        })
      }

      return perm
    })

    const actorName = await resolveActorName(actorUserId)

    await ActivityLogService.record({
      userId: actorUserId,
      actorName,
      activity: 'Tambah Hak Akses',
      action: 'create',
      auditAction: AuditAction.CREATE,
      module: 'access_permissions',
      description: `${actorName} menambahkan hak akses "${action}:${subject}" dengan ${validRoleIds.length} peran terkait.`,
      status: 'success',
      target: {
        type: 'Permission',
        id: created.id,
        name: `${action}:${subject}`
      },
      ipAddress: reqCtx?.ipAddress,
      userAgent: reqCtx?.userAgent
    })

    return {
      success: true as const,
      statusCode: 201,
      message: `Hak akses "${action}:${subject}" berhasil dibuat.`,
      data: created
    }
  }

  static async updatePermission(
    id: string,
    input: {
      action?: string
      subject?: string
      description?: string | null
      roleIds?: string[]
    },
    actorUserId?: string | null,
    reqCtx?: ActivityRequestContext
  ) {
    const existing = await prisma.permission.findUnique({
      where: { id },
      include: {
        roles: { select: { roleId: true } }
      }
    })

    if (!existing) {
      return {
        success: false as const,
        statusCode: 404,
        message: 'Data hak akses tidak ditemukan.'
      }
    }

    const existingKey = `${existing.action}:${existing.subject}`
    const isCore = CORE_PERMISSION_KEYS.has(existingKey)

    const nextAction =
      input.action !== undefined ? normalizeSlugToken(input.action) : existing.action
    const nextSubject =
      input.subject !== undefined ? normalizeSlugToken(input.subject) : existing.subject
    const nextDescription =
      input.description !== undefined ? toNull(input.description) : existing.description

    if (!nextAction || nextAction.length < 2 || !nextSubject || nextSubject.length < 2) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Aksi dan subjek harus berisi minimal 2 karakter alfanumerik/underscore.'
      }
    }

    if (isCore && (nextAction !== existing.action || nextSubject !== existing.subject)) {
      return {
        success: false as const,
        statusCode: 400,
        message: `Key hak akses inti "${existingKey}" tidak dapat diubah. Anda tetap bisa memperbarui deskripsi dan penugasan perannya.`
      }
    }

    if (nextAction !== existing.action || nextSubject !== existing.subject) {
      const conflict = await prisma.permission.findUnique({
        where: { action_subject: { action: nextAction, subject: nextSubject } },
        select: { id: true }
      })

      if (conflict && conflict.id !== id) {
        return {
          success: false as const,
          statusCode: 409,
          message: `Hak akses "${nextAction}:${nextSubject}" sudah digunakan.`
        }
      }
    }

    const syncRoles = Array.isArray(input.roleIds)
    const desiredRoleIds = syncRoles
      ? Array.from(
          new Set(input.roleIds!.filter(rid => typeof rid === 'string' && rid.trim().length > 0))
        )
      : null

    await prisma.$transaction(async tx => {
      await tx.permission.update({
        where: { id },
        data: {
          action: nextAction,
          subject: nextSubject,
          description: nextDescription
        }
      })

      if (desiredRoleIds !== null) {
        await tx.rolePermission.deleteMany({
          where: { permissionId: id }
        })

        if (desiredRoleIds.length > 0) {
          await tx.rolePermission.createMany({
            data: desiredRoleIds.map(roleId => ({
              roleId,
              permissionId: id,
              assignedById: actorUserId ?? null
            })),
            skipDuplicates: true
          })
        }
      }
    })

    const actorName = await resolveActorName(actorUserId)

    await ActivityLogService.record({
      userId: actorUserId,
      actorName,
      activity: 'Perbarui Hak Akses',
      action: 'update',
      auditAction: AuditAction.UPDATE,
      module: 'access_permissions',
      description: `${actorName} memperbarui hak akses "${nextAction}:${nextSubject}".`,
      status: 'success',
      target: {
        type: 'Permission',
        id,
        name: `${nextAction}:${nextSubject}`
      },
      ipAddress: reqCtx?.ipAddress,
      userAgent: reqCtx?.userAgent
    })

    return {
      success: true as const,
      statusCode: 200,
      message: `Hak akses "${nextAction}:${nextSubject}" berhasil diperbarui.`
    }
  }

  static async toggleRolePermission(
    roleId: string,
    permissionId: string,
    assigned: boolean,
    actorUserId?: string | null,
    reqCtx?: ActivityRequestContext
  ) {
    const [role, permission] = await Promise.all([
      prisma.role.findUnique({ where: { id: roleId }, select: { id: true, name: true, displayName: true } }),
      prisma.permission.findUnique({
        where: { id: permissionId },
        select: { id: true, action: true, subject: true }
      })
    ])

    if (!role || !permission) {
      return {
        success: false as const,
        statusCode: 404,
        message: 'Peran atau hak akses tidak ditemukan.'
      }
    }

    if (assigned) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId, permissionId } },
        update: { assignedById: actorUserId ?? null, assignedAt: new Date() },
        create: { roleId, permissionId, assignedById: actorUserId ?? null }
      })
    } else {
      await prisma.rolePermission.deleteMany({
        where: { roleId, permissionId }
      })
    }

    const permKey = `${permission.action}:${permission.subject}`
    const actorName = await resolveActorName(actorUserId)

    await ActivityLogService.record({
      userId: actorUserId,
      actorName,
      activity: assigned ? 'Berikan Hak Akses ke Peran' : 'Cabut Hak Akses dari Peran',
      action: 'update',
      auditAction: AuditAction.UPDATE,
      module: 'access_permissions',
      description: `${actorName} ${assigned ? 'menambahkan' : 'mencabut'} hak akses "${permKey}" pada peran ${role.displayName}.`,
      status: 'success',
      target: {
        type: 'Permission',
        id: permission.id,
        name: permKey
      },
      ipAddress: reqCtx?.ipAddress,
      userAgent: reqCtx?.userAgent
    })

    return {
      success: true as const,
      statusCode: 200,
      message: assigned
        ? `Hak akses "${permKey}" ditambahkan ke peran ${role.displayName}.`
        : `Hak akses "${permKey}" dicabut dari peran ${role.displayName}.`
    }
  }

  static async deletePermission(
    id: string,
    actorUserId?: string | null,
    reqCtx?: ActivityRequestContext
  ) {
    const existing = await prisma.permission.findUnique({
      where: { id },
      select: { id: true, action: true, subject: true }
    })

    if (!existing) {
      return {
        success: false as const,
        statusCode: 404,
        message: 'Data hak akses tidak ditemukan.'
      }
    }

    const permKey = `${existing.action}:${existing.subject}`

    if (CORE_PERMISSION_KEYS.has(permKey)) {
      return {
        success: false as const,
        statusCode: 400,
        message: `Hak akses inti "${permKey}" tidak diperbolehkan untuk dihapus.`
      }
    }

    await prisma.permission.delete({ where: { id } })

    const actorName = await resolveActorName(actorUserId)

    await ActivityLogService.record({
      userId: actorUserId,
      actorName,
      activity: 'Hapus Hak Akses',
      action: 'delete',
      auditAction: AuditAction.DELETE,
      module: 'access_permissions',
      description: `${actorName} menghapus hak akses "${permKey}".`,
      status: 'success',
      target: {
        type: 'Permission',
        id: existing.id,
        name: permKey
      },
      ipAddress: reqCtx?.ipAddress,
      userAgent: reqCtx?.userAgent
    })

    return {
      success: true as const,
      statusCode: 200,
      message: `Hak akses "${permKey}" berhasil dihapus.`
    }
  }
}
