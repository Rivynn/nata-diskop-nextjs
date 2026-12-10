import { prisma } from '@/libs/prisma'
import { ActivityLogService, type ActivityRequestContext } from '@/services/activity-log.service'
import { NotificationService, type PanelKey } from '@/services/notification.service'

export type RoleCardDto = {
  id: string
  title: string
  key: string
  icon: string
  description: string
  color: 'success' | 'info' | 'warning' | 'secondary' | 'primary'
  totalUsers: number
  users: Array<{
    id: string
    name: string
    username: string
    avatar: string
  }>
}

const ROLE_VISUAL_MAP: Record<
  string,
  {
    icon: string
    color: RoleCardDto['color']
    defaultDescription: string
  }
> = {
  ADMIN: {
    icon: 'tabler-shield',
    color: 'success',
    defaultDescription: 'Mengelola sistem dan seluruh akses pengguna.'
  },
  SUPER_ADMIN: {
    icon: 'tabler-shield',
    color: 'success',
    defaultDescription: 'Mengelola sistem dan seluruh akses pengguna.'
  },
  STAFF: {
    icon: 'tabler-building',
    color: 'info',
    defaultDescription: 'Mengelola operasional program dan pelatihan.'
  },
  PEGAWAI: {
    icon: 'tabler-building',
    color: 'info',
    defaultDescription: 'Mengelola operasional program dan pelatihan.'
  },
  TRAINER: {
    icon: 'tabler-presentation',
    color: 'warning',
    defaultDescription: 'Menyelenggarakan dan mengelola kegiatan pelatihan.'
  },
  PELATIH: {
    icon: 'tabler-presentation',
    color: 'warning',
    defaultDescription: 'Menyelenggarakan dan mengelola kegiatan pelatihan.'
  },
  PARTICIPANT: {
    icon: 'tabler-users',
    color: 'secondary',
    defaultDescription: 'Mengikuti program dan pengembangan kompetensi.'
  },
  PESERTA: {
    icon: 'tabler-users',
    color: 'secondary',
    defaultDescription: 'Mengikuti program dan pengembangan kompetensi.'
  },
  VENDOR: {
    icon: 'tabler-building-skyscraper',
    color: 'primary',
    defaultDescription: 'Mendukung kerja sama dan kebutuhan tenaga kerja.'
  },
  MITRA: {
    icon: 'tabler-building-skyscraper',
    color: 'primary',
    defaultDescription: 'Mendukung kerja sama dan kebutuhan tenaga kerja.'
  }
}

const FALLBACK_COLORS: RoleCardDto['color'][] = [
  'success',
  'info',
  'warning',
  'secondary',
  'primary'
]

function resolveRoleHrefByPanel(panel?: string | null): {
  defaultHref: string
  hrefByPanel: Partial<Record<PanelKey, string>>
} {
  const normalizedPanel = String(panel || '').toUpperCase()
  const hrefByPanel: Partial<Record<PanelKey, string>> = {
    admin: '/admin/roles',
    employee: '/employee/roles',
    participants: '/participants/roles'
  }

  if (normalizedPanel === 'TRAINER') {
    return { defaultHref: '/admin/roles', hrefByPanel: { ...hrefByPanel, trainer: '/admin/roles' } }
  }
  if (normalizedPanel === 'VENDOR') {
    return { defaultHref: '/admin/roles', hrefByPanel: { ...hrefByPanel, vendor: '/admin/roles' } }
  }

  return { defaultHref: '/admin/roles', hrefByPanel }
}

export class RoleService {
  static async getRoleCards(): Promise<RoleCardDto[]> {
    const roles = await prisma.role.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'asc' },
      include: {
        users: {
          where: {
            user: { isActive: true }
          },
          orderBy: { assignedAt: 'desc' },
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                username: true,
                profile: {
                  select: {
                    avatarUrl: true,
                    updatedAt: true
                  }
                }
              }
            }
          }
        }
      }
    })

    return roles.map((role, index) => {
      const upperKey = role.name.toUpperCase()
      const visual = ROLE_VISUAL_MAP[upperKey]

      const previewUsers = role.users.slice(0, 3).map(ur => {
        const rawAvatar = ur.user.profile?.avatarUrl?.trim()
        const stamp = ur.user.profile?.updatedAt?.getTime() || Date.now()
        let avatar = `/images/avatars/default.png`

        if (rawAvatar) {
          avatar =
            rawAvatar.startsWith('data:') || rawAvatar.startsWith('http')
              ? rawAvatar
              : `${rawAvatar}${rawAvatar.includes('?') ? '&' : '?'}v=${stamp}`
        }

        return {
          id: ur.user.id,
          name: ur.user.fullName,
          username: ur.user.username || ur.user.id,
          avatar
        }
      })

      return {
        id: role.id,
        title: role.displayName || role.name,
        key: upperKey,
        icon: visual?.icon || 'tabler-shield-check',
        description:
          role.description?.trim() ||
          visual?.defaultDescription ||
          'Hak akses dan peran pengguna pada sistem.',
        color: visual?.color || FALLBACK_COLORS[index % FALLBACK_COLORS.length],
        totalUsers: role.users.length,
        users: previewUsers
      }
    })
  }

  static async updateRoleDisplay(
    roleId: string,
    payload: { displayName: string; description?: string | null },
    actorUserId: string,
    meta: ActivityRequestContext = {}
  ) {
    const existing = await prisma.role.findUnique({ where: { id: roleId } })

    if (!existing) {
      return null
    }

    const updated = await prisma.$transaction(async tx => {
      const role = await tx.role.update({
        where: { id: roleId },
        data: {
          displayName: payload.displayName.trim(),
          description:
            payload.description !== undefined
              ? payload.description?.trim() || null
              : existing.description
        }
      })

      await ActivityLogService.record(
        {
          userId: actorUserId,
          action: 'ROLE_UPDATED',
          module: 'ROLE',
          description: `Memperbarui tampilan role ${role.name} (${role.displayName})`,
          metadata: {
            roleId: role.id,
            roleName: role.name,
            updatedFields: ['displayName', 'description']
          },
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent
        },
        { tx, swallowError: false }
      )

      return role
    })

    // Ambil user aktif yang berada pada role ini, lalu kecualikan user dengan role ADMIN agar tidak terima notif ganda
    const [roleAssignments, adminAssignments] = await Promise.all([
      prisma.userRole.findMany({
        where: {
          roleId: updated.id,
          user: {
            isActive: true,
            deletedAt: null
          }
        },
        select: { userId: true }
      }),
      prisma.userRole.findMany({
        where: {
          role: {
            name: { in: ['ADMIN', 'SUPER_ADMIN'] },
            isActive: true
          },
          user: {
            isActive: true,
            deletedAt: null
          }
        },
        select: { userId: true }
      })
    ])

    const adminUserIds = new Set(adminAssignments.map(a => a.userId))
    const memberUserIds = Array.from(
      new Set(roleAssignments.map(a => a.userId).filter(uid => !adminUserIds.has(uid)))
    )

    const { defaultHref, hrefByPanel } = resolveRoleHrefByPanel(updated.panel)
    const notifTitle = `Perubahan Peran — ${updated.displayName}`
    const notifSubtitle = `Detail tampilan peran ${updated.name} telah diperbarui${
      updated.description ? `: ${updated.description}` : '.'
    }`

    const notifTasks: Promise<unknown>[] = [
      NotificationService.create({
        scope: 'ROLE',
        targetRole: 'ADMIN',
        category: 'ROLE_UPDATED',
        title: notifTitle,
        subtitle: notifSubtitle,
        href: defaultHref,
        hrefByPanel,
        avatarIcon: 'tabler-shield-cog',
        avatarColor: 'info',
        metadata: {
          roleId: updated.id,
          roleName: updated.name,
          displayName: updated.displayName
        }
      }).catch(err => console.error('[ROLE_UPDATE_ADMIN_NOTIF_ERROR]:', err))
    ]

    if (memberUserIds.length > 0) {
      notifTasks.push(
        NotificationService.create({
          scope: 'USERS',
          userIds: memberUserIds,
          category: 'ROLE_UPDATED',
          title: notifTitle,
          subtitle: notifSubtitle,
          href: defaultHref,
          hrefByPanel,
          avatarIcon: 'tabler-shield-cog',
          avatarColor: 'info',
          metadata: {
            roleId: updated.id,
            roleName: updated.name,
            displayName: updated.displayName
          }
        }).catch(err => console.error('[ROLE_UPDATE_MEMBERS_NOTIF_ERROR]:', err))
      )
    }

    void Promise.allSettled(notifTasks)

    return updated
  }
}
