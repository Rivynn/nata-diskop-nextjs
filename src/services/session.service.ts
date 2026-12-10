import { prisma } from '@/libs/prisma'
import { ActivityLogService, type ActivityRequestContext } from '@/services/activity-log.service'

const IDLE_THRESHOLD_MS = 15 * 60 * 1000
const DEFAULT_AVATAR = '/images/avatars/tasya-pp.png'

function formatIndoRelative(date: Date): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000))
  const diffMin = Math.floor(diffSec / 60)
  const diffHours = Math.floor(diffMin / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffSec < 60) return 'Baru saja'
  if (diffMin < 60) return `${diffMin} menit lalu`
  if (diffHours < 24) return `${diffHours} jam lalu`
  if (diffDays === 1) return 'Kemarin'
  if (diffDays < 7) return `${diffDays} hari lalu`

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date)
}

async function isAdminUser(userId: string): Promise<boolean> {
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

export class SessionService {
  static async listSessions(currentUserId: string, currentSessionId?: string | null) {
    const canViewAll = await isAdminUser(currentUserId)

    const sessions = await prisma.userSession.findMany({
      where: {
        status: { in: ['ACTIVE', 'IDLE'] },
        ...(canViewAll ? {} : { userId: currentUserId })
      },
      orderBy: { lastActivityAt: 'desc' },
      take: 100,
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            username: true,
            email: true,
            roles: {
              take: 1,
              orderBy: { assignedAt: 'asc' },
              include: {
                role: {
                  select: {
                    name: true,
                    displayName: true
                  }
                }
              }
            },
            profile: {
              select: {
                avatarUrl: true,
                updatedAt: true
              }
            }
          }
        }
      }
    })

    const now = Date.now()
    const staleActiveIds: string[] = []
    let markedCurrent = false

    const result = sessions.map(s => {
      const isIdle = now - new Date(s.lastActivityAt).getTime() > IDLE_THRESHOLD_MS

      if (isIdle && s.status === 'ACTIVE') {
        staleActiveIds.push(s.id)
      }

      const mappedStatus: 'active' | 'idle' = isIdle ? 'idle' : 'active'
      const normalizedDevice: 'desktop' | 'mobile' | 'tablet' =
        s.device === 'mobile' || s.device === 'tablet' ? s.device : 'desktop'

      const rawAvatar = s.user.profile?.avatarUrl?.trim()
      const stamp = s.user.profile?.updatedAt?.getTime() || Date.now()
      const avatar = rawAvatar
        ? rawAvatar.startsWith('data:') || rawAvatar.startsWith('http')
          ? rawAvatar
          : `${rawAvatar}${rawAvatar.includes('?') ? '&' : '?'}v=${stamp}`
        : DEFAULT_AVATAR

      const primaryRoleName = s.user.roles[0]?.role.name.toLowerCase() || 'peserta'
      const primaryRoleDisplayName = s.user.roles[0]?.role.displayName || null

      let isCurrent = false

      if (currentSessionId) {
        isCurrent = s.id === currentSessionId
      } else if (!markedCurrent && s.userId === currentUserId) {
        isCurrent = true
        markedCurrent = true
      }

      return {
        id: s.id,
        user: {
          id: s.user.id,
          name: s.user.fullName,
          username: s.user.username || s.user.email.split('@')[0] || 'user',
          avatar,
          role: primaryRoleName,
          roleLabel: primaryRoleDisplayName
        },
        device: normalizedDevice,
        operatingSystem:
          s.operatingSystem?.trim() ||
          (normalizedDevice === 'mobile' ? 'Perangkat Mobile' : 'Windows / Desktop'),
        browser: s.browser?.trim() || 'Google Chrome',
        ipAddress: s.ipAddress || '127.0.0.1',
        location: s.location || 'Banjarbaru, Kalimantan Selatan',
        lastActivityAt: formatIndoRelative(new Date(s.lastActivityAt)),
        loginAt: formatIndoRelative(new Date(s.loggedInAt)),
        status: mappedStatus,
        isCurrent
      }
    })

    if (staleActiveIds.length > 0) {
      await prisma.userSession
        .updateMany({
          where: { id: { in: staleActiveIds } },
          data: { status: 'IDLE' }
        })
        .catch(err => console.error('Failed to mark idle sessions:', err))
    }

    return result
  }

  static async revokeSession(
    sessionId: string,
    actorUserId: string,
    meta: ActivityRequestContext = {}
  ) {
    const [existing, canManageAll] = await Promise.all([
      prisma.userSession.findUnique({
        where: { id: sessionId },
        include: {
          user: {
            select: { id: true, fullName: true }
          }
        }
      }),
      isAdminUser(actorUserId)
    ])

    if (!existing) {
      return { status: 'NOT_FOUND' as const }
    }

    if (!canManageAll && existing.userId !== actorUserId) {
      return { status: 'FORBIDDEN' as const }
    }

    await prisma.$transaction(async tx => {
      await tx.userSession.update({
        where: { id: sessionId },
        data: {
          status: 'REVOKED',
          revokedAt: new Date()
        }
      })

      await ActivityLogService.record(
        {
          userId: actorUserId,
          action: 'SESSION_REVOKED',
          module: 'SECURITY',
          description: `Memutuskan sesi ${existing.operatingSystem} (${existing.browser}) milik ${existing.user.fullName}`,
          metadata: {
            revokedSessionId: existing.id,
            targetUserId: existing.userId,
            device: existing.device,
            ipAddress: existing.ipAddress
          },
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent
        },
        { tx, swallowError: false }
      )
    })

    return { status: 'REVOKED' as const, session: existing }
  }
}
