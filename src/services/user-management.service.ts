import crypto from 'crypto'
import bcrypt from 'bcryptjs'

import { prisma } from '@/libs/prisma'
import { ActivityLogService, type ActivityRequestContext } from '@/services/activity-log.service'

const DEFAULT_AVATAR = '/images/avatars/default.png'

const STRICT_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/

const ROLE_ORDER: Record<string, number> = {
  admin: 1,
  pegawai: 2,
  pelatih: 3,
  peserta: 4,
  mitra: 5
}

const ROLE_CANDIDATES: Record<string, string[]> = {
  admin: ['ADMIN', 'ADMINISTRATOR', 'SUPER_ADMIN', 'admin', 'administrator'],
  pegawai: ['PEGAWAI', 'STAFF', 'pegawai', 'staff'],
  pelatih: ['PELATIH', 'TRAINER', 'pelatih', 'trainer'],
  peserta: ['PESERTA', 'PARTICIPANT', 'peserta', 'participant'],
  mitra: ['MITRA', 'VENDOR', 'mitra', 'vendor']
}

export type AdminUserStatus = 'active' | 'pending' | 'inactive'

export type UserStatsSummary = {
  totalUsers: number
  activeUsers: number
  pendingUsers: number
  newUsersThisMonth: number
  totalTrend: string
  activeTrend: string
  pendingTrend: string
  newTrend: string
}

export type AdminUserRow = {
  id: string
  fullName: string
  username: string
  email: string
  nip: string | null
  nik: string | null
  phone: string
  avatar: string
  role: string
  roleDisplayName: string
  isPrimaryAdmin: boolean
  status: AdminUserStatus
  emailVerified: boolean
  emailVerifiedAt: string | null
  createdAt: string
}

function formatAvatarUrl(
  raw?: string | null,
  updatedAt?: Date | null,
  fallbackStamp?: number
): string {
  const trimmed = raw?.trim()
  if (!trimmed) return DEFAULT_AVATAR

  const stamp = updatedAt?.getTime() || fallbackStamp || Date.now()
  if (trimmed.startsWith('data:') || trimmed.startsWith('http')) {
    return trimmed
  }

  return `${trimmed}${trimmed.includes('?') ? '&' : '?'}v=${stamp}`
}

function formatPhone62(rawPhone?: string | null): string {
  const digits = (rawPhone || '').replace(/\D/g, '')
  if (!digits) return '—'
  if (digits.startsWith('62')) return digits
  if (digits.startsWith('0')) return `62${digits.slice(1)}`

  return `62${digits}`
}

function normalizeDigits(raw?: string | null, maxLength = 18): string | null {
  const digits = (raw || '').replace(/\D/g, '').slice(0, maxLength)
  return digits.length > 0 ? digits : null
}

function normalizeRoleSlug(rawName?: string | null): string {
  const lower = (rawName || 'peserta').trim().toLowerCase()

  if (lower === 'super_admin' || lower === 'administrator' || lower === 'admin') {
    return 'admin'
  }
  if (lower === 'staff' || lower === 'pegawai') return 'pegawai'
  if (lower === 'trainer' || lower === 'pelatih') return 'pelatih'
  if (lower === 'participant' || lower === 'peserta') return 'peserta'
  if (lower === 'vendor' || lower === 'mitra') return 'mitra'

  return ''
}

function resolveAccountStatus(user: {
  isActive: boolean
  lastStatusAction?: string | null
}): AdminUserStatus {
  if (user.isActive) return 'active'
  if (user.lastStatusAction === 'inactive') return 'inactive'
  if (user.lastStatusAction === 'pending') return 'pending'

  return 'pending'
}

function resolveEmailVerification(info?: {
  emailVerified?: boolean
  emailVerifiedAt?: string | null
}): { emailVerified: boolean; emailVerifiedAt: string | null } {
  const verified = Boolean(info?.emailVerified || info?.emailVerifiedAt)

  if (!verified) {
    return { emailVerified: false, emailVerifiedAt: null }
  }

  return {
    emailVerified: true,
    emailVerifiedAt: info?.emailVerifiedAt || new Date().toISOString()
  }
}

async function findRoleRecordStrict(rawRole: string) {
  const slug = normalizeRoleSlug(rawRole)
  if (!slug || !ROLE_CANDIDATES[slug]) {
    return null
  }

  const candidateNames = ROLE_CANDIDATES[slug]
  const allRoles = await prisma.role.findMany({
    select: {
      id: true,
      name: true,
      displayName: true,
      isActive: true
    }
  })

  return (
    allRoles.find(r =>
      candidateNames.some(c => c.toLowerCase() === r.name.trim().toLowerCase())
    ) ?? null
  )
}

function mapToAdminUserRow(
  u: {
    id: string
    fullName: string
    username: string | null
    email: string
    nip: string | null
    isActive: boolean
    createdAt: Date
    profile: {
      nik: string | null
      phone: string | null
      avatarUrl: string | null
      updatedAt: Date
    } | null
    roles: {
      role: {
        name: string
        displayName: string
        isActive: boolean
      }
    }[]
  },
  state?: {
    isPrimaryAdmin?: boolean
    lastStatusAction?: string | null
    emailVerified?: boolean
    emailVerifiedAt?: string | null
  }
): AdminUserRow {
  const activeRoleEntry = u.roles.find(r => r.role.isActive) || u.roles[0]
  const roleSlug = normalizeRoleSlug(activeRoleEntry?.role.name) || 'peserta'
  const roleDisplayName = activeRoleEntry?.role.displayName || roleSlug
  const verification = resolveEmailVerification({
    emailVerified: state?.emailVerified,
    emailVerifiedAt: state?.emailVerifiedAt
  })

  return {
    id: u.id,
    fullName: u.fullName,
    username: u.username || u.email.split('@')[0] || 'user',
    email: u.email,
    nip: u.nip || null,
    nik: u.profile?.nik || null,
    phone: formatPhone62(u.profile?.phone),
    avatar: formatAvatarUrl(
      u.profile?.avatarUrl,
      u.profile?.updatedAt,
      new Date(u.createdAt).getTime()
    ),
    role: roleSlug,
    roleDisplayName,
    isPrimaryAdmin: roleSlug === 'admin' && Boolean(state?.isPrimaryAdmin),
    status: resolveAccountStatus({
      isActive: u.isActive,
      lastStatusAction: state?.lastStatusAction
    }),
    emailVerified: verification.emailVerified,
    emailVerifiedAt: verification.emailVerifiedAt,
    createdAt: u.createdAt.toISOString()
  }
}

export class UserManagementService {
  static async isAdmin(userId: string): Promise<boolean> {
    const userRoles = await prisma.userRole.findMany({
      where: { userId },
      include: {
        role: {
          select: {
            name: true,
            panel: true,
            isActive: true
          }
        }
      }
    })

    return userRoles.some(
      ur =>
        ur.role.isActive &&
        (ur.role.panel === 'ADMIN' ||
          ur.role.name.toUpperCase() === 'ADMIN' ||
          ur.role.name.toUpperCase() === 'SUPER_ADMIN')
    )
  }

  static async isAdminOrStaff(userId: string): Promise<boolean> {
    const userRoles = await prisma.userRole.findMany({
      where: { userId },
      include: {
        role: {
          select: {
            name: true,
            panel: true,
            isActive: true
          }
        }
      }
    })

    return userRoles.some(ur => {
      if (!ur.role.isActive) return false
      const name = ur.role.name.toUpperCase()
      const panel = ur.role.panel.toUpperCase()

      return (
        panel === 'ADMIN' ||
        panel === 'STAFF' ||
        panel === 'PEGAWAI' ||
        name === 'ADMIN' ||
        name === 'SUPER_ADMIN' ||
        name === 'ADMINISTRATOR' ||
        name === 'STAFF' ||
        name === 'PEGAWAI' ||
        name === 'EMPLOYEE'
      )
    })
  }

  static async getPrimaryAdminId(): Promise<string | null> {
    const admins = await prisma.user.findMany({
      where: {
        roles: {
          some: {
            role: {
              name: {
                in: ['ADMIN', 'ADMINISTRATOR', 'SUPER_ADMIN', 'admin', 'administrator']
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'asc' },
      select: { id: true }
    })

    if (admins.length === 0) return null

    const adminIds = new Set(admins.map(a => a.id))
    const transferLogs = await prisma.activityLog.findMany({
      where: {
        module: 'USERS',
        action: 'transfer_primary_admin'
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: { metadata: true }
    })

    for (const log of transferLogs) {
      const meta =
        log.metadata && typeof log.metadata === 'object'
          ? (log.metadata as { toAdminId?: string })
          : null
      if (meta?.toAdminId && adminIds.has(meta.toAdminId)) {
        return meta.toAdminId
      }
    }

    return admins[0].id
  }

  static async transferPrimaryAdmin(
    fromAdminId: string,
    toAdminId: string,
    actorUserId: string,
    meta: ActivityRequestContext = {}
  ) {
    if (fromAdminId === toAdminId) {
      return { status: 'SAME_USER' as const }
    }

    const currentPrimaryId = await this.getPrimaryAdminId()
    if (!currentPrimaryId || currentPrimaryId !== fromAdminId || actorUserId !== currentPrimaryId) {
      return { status: 'FORBIDDEN_TRANSFER' as const }
    }

    const [fromUser, toUser] = await Promise.all([
      prisma.user.findUnique({
        where: { id: fromAdminId },
        select: { id: true, fullName: true }
      }),
      prisma.user.findUnique({
        where: { id: toAdminId },
        include: { roles: { include: { role: true } } }
      })
    ])

    if (!fromUser || !toUser) {
      return { status: 'NOT_FOUND' as const }
    }

    const targetIsAdmin = toUser.roles.some(r => normalizeRoleSlug(r.role.name) === 'admin')
    if (!targetIsAdmin) {
      return { status: 'TARGET_NOT_ADMIN' as const }
    }

    await prisma.$transaction(async tx => {
      await tx.user.update({
        where: { id: toAdminId },
        data: { isActive: true }
      })

      await ActivityLogService.record(
        {
          userId: actorUserId,
          activity: 'Transfer Kepemilikan Administrator Utama',
          action: 'transfer_primary_admin',
          module: 'USERS',
          description: `Mentransfer kepemilikan Administrator Utama dari ${fromUser.fullName} kepada ${toUser.fullName}`,
          status: 'success',
          target: {
            type: 'user',
            id: toUser.id,
            name: toUser.fullName
          },
          metadata: {
            fromAdminId,
            toAdminId,
            fromAdminName: fromUser.fullName,
            toAdminName: toUser.fullName
          },
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent
        },
        { tx, swallowError: false }
      )
    })

    return { status: 'TRANSFERRED' as const }
  }

  static async getUserById(userId: string): Promise<AdminUserRow | null> {
    const [user, primaryAdminId, logs] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        include: {
          profile: {
            select: {
              nik: true,
              phone: true,
              avatarUrl: true,
              updatedAt: true
            }
          },
          roles: {
            orderBy: { assignedAt: 'asc' },
            include: {
              role: {
                select: {
                  name: true,
                  displayName: true,
                  isActive: true
                }
              }
            }
          }
        }
      }),
      this.getPrimaryAdminId(),
      prisma.activityLog.findMany({
        where: {
          module: 'USERS',
          targetType: 'user',
          targetId: userId,
          action: { in: ['create', 'update', 'verify'] }
        },
        orderBy: { createdAt: 'desc' },
        take: 25,
        select: { action: true, metadata: true }
      })
    ])

    if (!user) return null

    let lastStatusAction: string | null = null
    let emailVerified = false
    let emailVerifiedAt: string | null = null

    for (const log of logs) {
      const meta =
        log.metadata && typeof log.metadata === 'object'
          ? (log.metadata as {
            statusAfter?: string
            emailVerified?: boolean
            emailVerifiedAt?: string | null
          })
          : null

      if (!lastStatusAction && meta?.statusAfter) {
        if (
          meta.statusAfter === 'active' ||
          meta.statusAfter === 'pending' ||
          meta.statusAfter === 'inactive'
        ) {
          lastStatusAction = meta.statusAfter
        }
      }

      if (!emailVerified && meta?.emailVerified !== undefined) {
        emailVerified = Boolean(meta.emailVerified)
        emailVerifiedAt = meta.emailVerified ? meta.emailVerifiedAt || null : null
      }
    }

    return mapToAdminUserRow(user, {
      isPrimaryAdmin: primaryAdminId === user.id,
      lastStatusAction,
      emailVerified,
      emailVerifiedAt
    })
  }

  static async getUsersAndStats(): Promise<{
    users: AdminUserRow[]
    stats: UserStatsSummary
  }> {
    const now = new Date()
    const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const startOfPrevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)

    const [
      users,
      totalUsers,
      activeUsers,
      newUsersThisMonth,
      newUsersPrevMonth,
      userLogs,
      primaryAdminId
    ] = await Promise.all([
      prisma.user.findMany({
        where: { deletedAt: null },
        orderBy: [{ createdAt: 'desc' }, { fullName: 'asc' }],
        take: 1000,
        include: {
          profile: {
            select: {
              nik: true,
              phone: true,
              avatarUrl: true,
              updatedAt: true
            }
          },
          roles: {
            orderBy: { assignedAt: 'asc' },
            include: {
              role: {
                select: {
                  name: true,
                  displayName: true,
                  isActive: true
                }
              }
            }
          }
        }
      }),
      prisma.user.count({ where: { deletedAt: null } }),
      prisma.user.count({ where: { deletedAt: null, isActive: true } }),
      prisma.user.count({ where: { deletedAt: null, createdAt: { gte: startOfCurrentMonth } } }),
      prisma.user.count({
        where: {
          deletedAt: null,
          createdAt: {
            gte: startOfPrevMonth,
            lt: startOfCurrentMonth
          }
        }
      }),
      prisma.activityLog.findMany({
        where: {
          module: 'USERS',
          targetType: 'user',
          action: { in: ['create', 'update', 'verify'] },
          targetId: { not: null }
        },
        orderBy: { createdAt: 'desc' },
        take: 1000,
        select: {
          targetId: true,
          action: true,
          metadata: true
        }
      }),
      this.getPrimaryAdminId()
    ])

    const statusByUserId = new Map<string, AdminUserStatus>()
    const verificationByUserId = new Map<
      string,
      { emailVerified: boolean; emailVerifiedAt: string | null }
    >()

    for (const log of userLogs) {
      if (!log.targetId) continue

      const meta =
        log.metadata && typeof log.metadata === 'object'
          ? (log.metadata as {
            statusAfter?: string
            emailVerified?: boolean
            emailVerifiedAt?: string | null
          })
          : null

      if (!statusByUserId.has(log.targetId) && meta?.statusAfter) {
        if (
          meta.statusAfter === 'active' ||
          meta.statusAfter === 'pending' ||
          meta.statusAfter === 'inactive'
        ) {
          statusByUserId.set(log.targetId, meta.statusAfter)
        }
      }

      if (!verificationByUserId.has(log.targetId) && meta?.emailVerified !== undefined) {
        verificationByUserId.set(log.targetId, {
          emailVerified: Boolean(meta.emailVerified),
          emailVerifiedAt: meta.emailVerified ? meta.emailVerifiedAt || null : null
        })
      }
    }

    const calcTrend = (current: number, prev: number) => {
      if (prev <= 0) return current > 0 ? '+100%' : '0%'
      const pct = (((current - prev) / prev) * 100).toFixed(1)

      return `${Number(pct) >= 0 ? '+' : ''}${pct}%`
    }

    const mappedUsers: AdminUserRow[] = users.map(u => {
      const verification = verificationByUserId.get(u.id)

      return mapToAdminUserRow(u, {
        isPrimaryAdmin: primaryAdminId === u.id,
        lastStatusAction: statusByUserId.get(u.id) ?? null,
        emailVerified: verification?.emailVerified ?? false,
        emailVerifiedAt: verification?.emailVerifiedAt ?? null
      })
    })

    mappedUsers.sort((a, b) => {
      if (a.isPrimaryAdmin !== b.isPrimaryAdmin) {
        return a.isPrimaryAdmin ? -1 : 1
      }
      const rankA = ROLE_ORDER[a.role] ?? 99
      const rankB = ROLE_ORDER[b.role] ?? 99
      if (rankA !== rankB) return rankA - rankB

      return a.fullName.localeCompare(b.fullName, 'id-ID')
    })

    const pendingUsers = mappedUsers.filter(u => u.status === 'pending').length
    const activeRatio = totalUsers > 0 ? ((activeUsers / totalUsers) * 100).toFixed(1) : '0.0'
    const pendingRatio = totalUsers > 0 ? ((pendingUsers / totalUsers) * 100).toFixed(1) : '0.0'

    return {
      users: mappedUsers,
      stats: {
        totalUsers,
        activeUsers,
        pendingUsers,
        newUsersThisMonth,
        totalTrend: calcTrend(newUsersThisMonth, newUsersPrevMonth),
        activeTrend: `${activeRatio}%`,
        pendingTrend: `${pendingRatio}%`,
        newTrend: calcTrend(newUsersThisMonth, newUsersPrevMonth)
      }
    }
  }

  static async createUser(
    input: {
      fullName: string
      username: string
      email: string
      nip?: string | null
      nik?: string | null
      phone?: string | null
      role: string
      status?: AdminUserStatus
      password?: string
      emailVerified?: boolean
    },
    actorUserId: string,
    meta: ActivityRequestContext = {}
  ) {
    const emailNormalized = input.email.trim().toLowerCase()
    const usernameNormalized = input.username.trim().toLowerCase()
    const roleRecord = await findRoleRecordStrict(input.role)

    if (!roleRecord) {
      return { status: 'INVALID_ROLE' as const }
    }

    const rawPassword = input.password?.trim() || crypto.randomBytes(9).toString('hex')
    if (input.password && !STRICT_PASSWORD_REGEX.test(input.password.trim())) {
      return { status: 'WEAK_PASSWORD' as const }
    }

    const passwordHash = await bcrypt.hash(rawPassword, 10)
    const nextStatus: AdminUserStatus = input.status ?? 'active'
    const isActive = nextStatus === 'active'
    const normalizedPhone = input.phone?.trim() ? formatPhone62(input.phone) : null
    const normalizedNip = normalizeDigits(input.nip, 18)
    const normalizedNik = normalizeDigits(input.nik, 16)
    const emailVerified = Boolean(input.emailVerified)
    const emailVerifiedAt = emailVerified ? new Date().toISOString() : null

    const duplicate = await prisma.user.findFirst({
      where: {
        OR: [
          { email: emailNormalized },
          { username: usernameNormalized },
          ...(normalizedNip ? [{ nip: normalizedNip }] : [])
        ]
      },
      select: { id: true, email: true, username: true, nip: true }
    })

    if (duplicate) {
      if (duplicate.email === emailNormalized) return { status: 'DUPLICATE_EMAIL' as const }
      if (duplicate.username === usernameNormalized) return { status: 'DUPLICATE_USERNAME' as const }
      return { status: 'DUPLICATE_NIP' as const }
    }

    if (normalizedNik) {
      const nikDuplicate = await prisma.profile.findUnique({
        where: { nik: normalizedNik },
        select: { id: true }
      })
      if (nikDuplicate) {
        return { status: 'DUPLICATE_NIK' as const }
      }
    }

    if (normalizedNip) {
      const empNipDuplicate = await prisma.employee.findUnique({
        where: { nip: normalizedNip },
        select: { id: true }
      })
      if (empNipDuplicate) {
        return { status: 'DUPLICATE_NIP' as const }
      }
    }

    const roleSlug = normalizeRoleSlug(roleRecord.name)

    const created = await prisma.$transaction(async tx => {
      if (!roleRecord.isActive) {
        await tx.role.update({
          where: { id: roleRecord.id },
          data: { isActive: true }
        })
      }

      const user = await tx.user.create({
        data: {
          fullName: input.fullName.trim(),
          username: usernameNormalized,
          email: emailNormalized,
          nip: normalizedNip,
          passwordHash,
          status: isActive ? 'ACTIVE' : 'PENDING',
          isActive,
          profile: {
            create: {
              nik: normalizedNik,
              phone: normalizedPhone,
              avatarUrl: DEFAULT_AVATAR
            }
          },
          roles: {
            create: {
              roleId: roleRecord.id,
              assignedById: actorUserId
            }
          },
          ...(roleSlug === 'peserta'
            ? {
                participantProfile: {
                  create: {
                    verificationStatus: 'PENDING'
                  }
                }
              }
            : {}),
          ...(roleSlug === 'pelatih'
            ? {
                trainerProfile: {
                  create: {
                    engagementType: 'PERMANENT',
                    engagementStatus: isActive ? 'ACTIVE' : 'INACTIVE'
                  }
                }
              }
            : {}),
          ...(roleSlug === 'pegawai'
            ? {
                employee: {
                  create: {
                    nip: normalizedNip,
                    fullName: input.fullName.trim(),
                    email: emailNormalized,
                    phone: normalizedPhone,
                    employeeType: 'INTERNAL',
                    employmentStatus: isActive ? 'ACTIVE' : 'INACTIVE',
                    isActive,
                    createdById: actorUserId
                  }
                }
              }
            : {}),
          ...(roleSlug === 'mitra'
            ? {
                vendorProfile: {
                  create: {
                    isPrimaryPic: false
                  }
                }
              }
            : {})
        },
        include: {
          profile: {
            select: {
              nik: true,
              phone: true,
              avatarUrl: true,
              updatedAt: true
            }
          },
          roles: {
            include: {
              role: {
                select: {
                  name: true,
                  displayName: true,
                  isActive: true
                }
              }
            }
          }
        }
      })

      await ActivityLogService.record(
        {
          userId: actorUserId,
          activity: 'Menambah Pengguna Baru',
          action: 'create',
          module: 'USERS',
          description: `Menambahkan akun ${user.fullName} (${user.email}) dengan role ${roleRecord.displayName}`,
          status: 'success',
          target: {
            type: 'user',
            id: user.id,
            name: user.fullName
          },
          metadata: {
            statusAfter: nextStatus,
            emailVerified,
            emailVerifiedAt
          },
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent
        },
        { tx, swallowError: false }
      )

      return user
    })

    const mappedUser = mapToAdminUserRow(
      {
        ...created,
        email: created.email ?? emailNormalized
      },
      {
        lastStatusAction: nextStatus,
        emailVerified,
        emailVerifiedAt
      }
    )

    return { status: 'CREATED' as const, user: mappedUser }
  }

  static async updateUser(
    userId: string,
    input: {
      fullName?: string
      username?: string
      email?: string
      nip?: string | null
      nik?: string | null
      phone?: string | null
      role?: string
      status?: AdminUserStatus
      password?: string
      verifyNow?: boolean
      emailVerified?: boolean
    },
    actorUserId: string,
    meta: ActivityRequestContext = {}
  ) {
    const [existing, primaryAdminId] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        include: {
          profile: true,
          roles: { include: { role: true } }
        }
      }),
      this.getPrimaryAdminId()
    ])

    if (!existing) {
      return { status: 'NOT_FOUND' as const }
    }

    const isTargetPrimary = primaryAdminId === userId
    const isActorPrimary = primaryAdminId === actorUserId

    if (isTargetPrimary) {
      if (input.role !== undefined) {
        return { status: 'PRIMARY_ADMIN_PROTECTED' as const }
      }
      if (input.status !== undefined && input.status !== 'active') {
        return { status: 'PRIMARY_ADMIN_PROTECTED' as const }
      }
      if (input.password !== undefined && !isActorPrimary) {
        return { status: 'PRIMARY_ADMIN_PROTECTED' as const }
      }
    }

    const userLogs = await prisma.activityLog.findMany({
      where: {
        module: 'USERS',
        targetType: 'user',
        targetId: userId,
        action: { in: ['create', 'update', 'verify'] }
      },
      orderBy: { createdAt: 'desc' },
      take: 25,
      select: { metadata: true }
    })

    let lastStatusAction: string | null = null
    let prevEmailVerified = false
    let prevEmailVerifiedAt: string | null = null

    for (const log of userLogs) {
      const m =
        log.metadata && typeof log.metadata === 'object'
          ? (log.metadata as {
            statusAfter?: string
            emailVerified?: boolean
            emailVerifiedAt?: string | null
          })
          : null

      if (!lastStatusAction && m?.statusAfter) {
        if (
          m.statusAfter === 'active' ||
          m.statusAfter === 'pending' ||
          m.statusAfter === 'inactive'
        ) {
          lastStatusAction = m.statusAfter
        }
      }

      if (m?.emailVerified !== undefined) {
        prevEmailVerified = Boolean(m.emailVerified)
        prevEmailVerifiedAt = m.emailVerified ? m.emailVerifiedAt || null : null
        break
      }
    }

    const prevRole = existing.roles[0]?.role.displayName || existing.roles[0]?.role.name || 'Peserta'
    const prevStatus = isTargetPrimary
      ? 'active'
      : resolveAccountStatus({
        isActive: existing.isActive,
        lastStatusAction
      })

    let targetRoleRecord: { id: string; name: string; displayName: string; isActive: boolean } | null =
      null

    if (input.role !== undefined) {
      if (userId === actorUserId) {
        return { status: 'CANNOT_CHANGE_OWN_ROLE' as const }
      }

      targetRoleRecord = await findRoleRecordStrict(input.role)

      if (!targetRoleRecord) {
        return { status: 'INVALID_ROLE' as const }
      }
    }

    let nextPasswordHash: string | undefined
    if (input.password !== undefined) {
      const trimmedPassword = input.password.trim()
      if (!STRICT_PASSWORD_REGEX.test(trimmedPassword)) {
        return { status: 'WEAK_PASSWORD' as const }
      }
      nextPasswordHash = await bcrypt.hash(trimmedPassword, 10)
    }

    const nextStatus: AdminUserStatus = isTargetPrimary ? 'active' : (input.status ?? prevStatus)
    const nextIsActive = nextStatus === 'active'

    const nextEmailVerified =
      input.verifyNow === true
        ? true
        : input.emailVerified !== undefined
          ? Boolean(input.emailVerified)
          : prevEmailVerified

    const nextEmailVerifiedAt = nextEmailVerified
      ? prevEmailVerifiedAt || new Date().toISOString()
      : null

    const normalizedPhone =
      input.phone !== undefined
        ? input.phone?.trim()
          ? formatPhone62(input.phone)
          : null
        : undefined

    const normalizedNip =
      input.nip !== undefined ? normalizeDigits(input.nip, 18) : undefined

    const normalizedNik =
      input.nik !== undefined ? normalizeDigits(input.nik, 16) : undefined

    const statusLabelMap: Record<AdminUserStatus, string> = {
      active: 'Aktif',
      pending: 'Menunggu',
      inactive: 'Nonaktif'
    }

    const updated = await prisma.$transaction(async tx => {
      if (targetRoleRecord) {
        if (!targetRoleRecord.isActive) {
          await tx.role.update({
            where: { id: targetRoleRecord.id },
            data: { isActive: true }
          })
        }

        await tx.userRole.deleteMany({ where: { userId } })
        await tx.userRole.create({
          data: {
            userId,
            roleId: targetRoleRecord.id
          }
        })
      }

      if (normalizedPhone !== undefined || normalizedNik !== undefined) {
        await tx.profile.upsert({
          where: { userId },
          create: {
            userId,
            phone: normalizedPhone ?? null,
            nik: normalizedNik ?? null,
            avatarUrl: DEFAULT_AVATAR
          },
          update: {
            ...(normalizedPhone !== undefined ? { phone: normalizedPhone } : {}),
            ...(normalizedNik !== undefined ? { nik: normalizedNik } : {})
          }
        })
      }

      const user = await tx.user.update({
        where: { id: userId },
        data: {
          ...(input.fullName !== undefined ? { fullName: input.fullName.trim() } : {}),
          ...(input.username !== undefined
            ? { username: input.username.trim().toLowerCase() }
            : {}),
          ...(input.email !== undefined
            ? { email: input.email.trim().toLowerCase() }
            : {}),
          ...(normalizedNip !== undefined ? { nip: normalizedNip } : {}),
          ...(nextPasswordHash !== undefined ? { passwordHash: nextPasswordHash } : {}),
          isActive: nextIsActive
        },
        include: {
          profile: true,
          roles: { include: { role: true } }
        }
      })

      const isRoleChanged = Boolean(
        targetRoleRecord && targetRoleRecord.displayName !== prevRole
      )
      const isStatusChanged = !isTargetPrimary && input.status !== undefined && input.status !== prevStatus
      const isPasswordChanged = Boolean(nextPasswordHash)
      const isEmailVerificationChanged =
        (input.verifyNow !== undefined || input.emailVerified !== undefined) &&
        nextEmailVerified !== prevEmailVerified

      await ActivityLogService.record(
        {
          userId: actorUserId,
          activity: isRoleChanged
            ? 'Mengubah Role Pengguna'
            : isPasswordChanged
              ? 'Reset Password Pengguna'
              : isEmailVerificationChanged
                ? nextEmailVerified
                  ? 'Verifikasi Email Pengguna'
                  : 'Membatalkan Verifikasi Email Pengguna'
                : isStatusChanged
                  ? nextStatus === 'active'
                    ? 'Mengaktifkan Akun Pengguna'
                    : nextStatus === 'inactive'
                      ? 'Menonaktifkan Akun Pengguna'
                      : 'Mengubah Status Akun Menjadi Menunggu'
                  : 'Memperbarui Data Pengguna',
          action: isRoleChanged
            ? 'change_role'
            : isPasswordChanged
              ? 'reset_password'
              : isEmailVerificationChanged
                ? 'verify'
                : 'update',
          module: 'USERS',
          description: isRoleChanged
            ? `Mengubah role ${user.fullName} dari ${prevRole} menjadi ${targetRoleRecord!.displayName}`
            : isPasswordChanged
              ? `Mengubah password akun ${user.fullName} oleh administrator`
              : isEmailVerificationChanged
                ? nextEmailVerified
                  ? `Memverifikasi email ${user.email} untuk akun ${user.fullName}`
                  : `Menandai email ${user.email} untuk akun ${user.fullName} sebagai belum terverifikasi`
                : isStatusChanged
                  ? `Mengubah status akun ${user.fullName} menjadi ${statusLabelMap[nextStatus]}`
                  : `Memperbarui profil dan data akun ${user.fullName}`,
          status: 'success',
          target: {
            type: 'user',
            id: user.id,
            name: user.fullName
          },
          metadata: {
            statusAfter: nextStatus,
            emailVerified: nextEmailVerified,
            emailVerifiedAt: nextEmailVerifiedAt,
            ...(isRoleChanged ? { before: prevRole, after: targetRoleRecord!.displayName } : {}),
            ...(isStatusChanged
              ? {
                before: statusLabelMap[prevStatus],
                after: statusLabelMap[nextStatus]
              }
              : {})
          },
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent
        },
        { tx, swallowError: false }
      )

      return user
    })

    return { status: 'UPDATED' as const, user: updated }
  }

  static async deleteUser(
    userId: string,
    actorUserId: string,
    meta: ActivityRequestContext = {}
  ) {
    if (userId === actorUserId) {
      return { status: 'CANNOT_DELETE_SELF' as const }
    }

    const [existing, primaryAdminId] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, fullName: true, email: true }
      }),
      this.getPrimaryAdminId()
    ])

    if (!existing) {
      return { status: 'NOT_FOUND' as const }
    }

    if (primaryAdminId === userId) {
      return { status: 'PRIMARY_ADMIN_PROTECTED' as const }
    }

    await prisma.$transaction(async tx => {
      await tx.user.delete({ where: { id: userId } })

      await ActivityLogService.record(
        {
          userId: actorUserId,
          activity: 'Menghapus Akun Pengguna',
          action: 'delete',
          module: 'USERS',
          description: `Menghapus akun ${existing.fullName} (${existing.email})`,
          status: 'success',
          target: {
            type: 'user',
            id: existing.id,
            name: existing.fullName
          },
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent
        },
        { tx, swallowError: false }
      )
    })

    return { status: 'DELETED' as const }
  }
}
