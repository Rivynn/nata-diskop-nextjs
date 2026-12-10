import type { AnnouncementCategory } from '@/generated/prisma/client'
import {
  AnnouncementScope,
  RegistrationStatus
} from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'
import { ActivityLogService } from '@/services/activity-log.service'
import { NotificationService } from '@/services/notification.service'

export type AnnouncementScopeKey = 'GLOBAL' | 'CLASS'
export type AnnouncementCategoryKey =
  | 'INFO'
  | 'SCHEDULE_CHANGE'
  | 'CANCELLATION'
  | 'URGENT'
  | 'SYSTEM'

export type AnnouncementClassOption = {
  id: string
  code: string
  title: string
  batchLabel: string | null
  status: string
}

export type AnnouncementRecord = {
  id: string
  publicId: string
  scope: AnnouncementScopeKey
  category: AnnouncementCategoryKey
  trainingId: string | null
  training: {
    id: string
    code: string
    title: string
    batchLabel: string | null
  } | null
  authorId: string | null
  authorRole: string
  author: {
    id: string
    name: string
    avatarUrl: string | null
  }
  title: string
  content: string
  imageUrl: string | null
  isPinned: boolean
  isRead: boolean
  readCount: number
  scheduledAt: string | null
  expiresAt: string | null
  publishedAt: string
  updatedAt: string
  canEdit: boolean
  canDelete: boolean
}

export type AnnouncementListResult = {
  items: AnnouncementRecord[]
  stats: {
    total: number
    unread: number
    global: number
    urgent: number
    pinned: number
  }
  trainingOptions: AnnouncementClassOption[]
  permissions: {
    canCreateClass: boolean
    canCreateGlobal: boolean
    viewerRoleLabel: string
  }
  schemaReady: boolean
}

export class AnnouncementServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'AnnouncementServiceError'
    this.statusCode = statusCode
  }
}

const VALID_CATEGORIES = new Set<AnnouncementCategoryKey>([
  'INFO',
  'SCHEDULE_CHANGE',
  'CANCELLATION',
  'URGENT',
  'SYSTEM'
])

function normalizeCategory(raw?: string | null): AnnouncementCategoryKey {
  const upper = String(raw || 'INFO')
    .trim()
    .toUpperCase() as AnnouncementCategoryKey
  return VALID_CATEGORIES.has(upper) ? upper : 'INFO'
}

function getCategoryNotificationStyle(category: AnnouncementCategoryKey) {
  switch (category) {
    case 'CANCELLATION':
      return { icon: 'tabler-calendar-off', color: 'error' }
    case 'URGENT':
      return { icon: 'tabler-urgent', color: 'error' }
    case 'SCHEDULE_CHANGE':
      return { icon: 'tabler-calendar-time', color: 'warning' }
    case 'SYSTEM':
      return { icon: 'tabler-settings-exclamation', color: 'info' }
    default:
      return { icon: 'tabler-speakerphone', color: 'primary' }
  }
}

function isMissingTableError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const code = (err as { code?: unknown }).code
  return code === 'P2021' || code === 'P2022'
}

type ViewerContext = {
  userId: string
  fullName: string
  avatarUrl: string | null
  roleNames: string[]
  isAdmin: boolean
  isStaff: boolean
  isTrainer: boolean
  isParticipant: boolean
  viewerRoleLabel: string
  trainerProfileId: string | null
  taughtTrainingIds: string[]
  enrolledTrainingIds: string[]
}

async function resolveViewerContext(userId: string): Promise<ViewerContext> {
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: {
      id: true,
      fullName: true,
      profile: { select: { avatarUrl: true } },
      roles: { select: { role: { select: { name: true } } } },
      trainerProfile: {
        select: {
          id: true,
          trainingAssignments: {
            select: { trainingId: true }
          }
        }
      },
      trainingParticipations: {
        select: { trainingId: true }
      },
      trainingRegistrations: {
        where: { registrationStatus: RegistrationStatus.APPROVED },
        select: { trainingId: true }
      }
    }
  })

  if (!user) {
    throw new AnnouncementServiceError('Pengguna tidak ditemukan.', 401)
  }

  const roleNames = user.roles.map(r => r.role.name.toUpperCase())
  const isAdmin = roleNames.some(r =>
    ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes(r)
  )
  const isStaff = roleNames.some(r =>
    ['STAFF', 'PEGAWAI', 'EMPLOYEE'].includes(r)
  )
  const isTrainer = roleNames.some(r =>
    ['TRAINER', 'PELATIH', 'INSTRUCTOR'].includes(r)
  )
  const isParticipant = roleNames.some(r =>
    ['PARTICIPANT', 'PESERTA'].includes(r)
  )

  const viewerRoleLabel = isAdmin
    ? 'Administrator'
    : isStaff
      ? 'Pegawai'
      : isTrainer
        ? 'Pelatih'
        : isParticipant
          ? 'Peserta'
          : 'Pengguna'

  const taughtTrainingIds = Array.from(
    new Set(
      (user.trainerProfile?.trainingAssignments ?? []).map(t => t.trainingId)
    )
  )

  const enrolledTrainingIds = Array.from(
    new Set([
      ...user.trainingParticipations.map(p => p.trainingId),
      ...user.trainingRegistrations.map(r => r.trainingId)
    ])
  )

  return {
    userId: user.id,
    fullName: user.fullName,
    avatarUrl: user.profile?.avatarUrl ?? null,
    roleNames,
    isAdmin,
    isStaff,
    isTrainer,
    isParticipant,
    viewerRoleLabel,
    trainerProfileId: user.trainerProfile?.id ?? null,
    taughtTrainingIds,
    enrolledTrainingIds
  }
}

function buildVisibilityWhere(ctx: ViewerContext) {
  if (ctx.isAdmin || ctx.isStaff) {
    return {}
  }

  const accessibleTrainingIds = Array.from(
    new Set([...ctx.taughtTrainingIds, ...ctx.enrolledTrainingIds])
  )

  return {
    OR: [
      { scope: AnnouncementScope.GLOBAL },
      { authorId: ctx.userId },
      ...(accessibleTrainingIds.length > 0
        ? [
            {
              scope: AnnouncementScope.CLASS,
              trainingId: { in: accessibleTrainingIds }
            }
          ]
        : [])
    ]
  }
}

export class AnnouncementService {
  static async listForUser(
    userId: string,
    filters?: {
      scope?: string | null
      category?: string | null
      trainingId?: string | null
      search?: string | null
      unreadOnly?: boolean
    }
  ): Promise<AnnouncementListResult> {
    const ctx = await resolveViewerContext(userId)

    const trainingWhere =
      ctx.isAdmin || ctx.isStaff
        ? { deletedAt: null }
        : {
            deletedAt: null,
            id: {
              in:
                ctx.taughtTrainingIds.length > 0
                  ? ctx.taughtTrainingIds
                  : ['__none__']
            }
          }

    const classPoolIds = Array.from(
      new Set([...ctx.taughtTrainingIds, ...ctx.enrolledTrainingIds])
    )

    const trainingFilterOptions = await prisma.training.findMany({
      where:
        ctx.isAdmin || ctx.isStaff
          ? { deletedAt: null }
          : {
              deletedAt: null,
              id: { in: classPoolIds.length > 0 ? classPoolIds : ['__none__'] }
            },
      orderBy: [{ startDate: 'desc' }, { createdAt: 'desc' }],
      select: {
        id: true,
        code: true,
        title: true,
        batchLabel: true,
        status: true
      }
    })

    // Options for creating/editing class announcements (trainer sees taught classes; admin/staff sees all)
    const composerTrainingOptions =
      ctx.isAdmin || ctx.isStaff
        ? trainingFilterOptions
        : await prisma.training.findMany({
            where: trainingWhere,
            orderBy: [{ startDate: 'desc' }, { createdAt: 'desc' }],
            select: {
              id: true,
              code: true,
              title: true,
              batchLabel: true,
              status: true
            }
          })

    try {
      const visibilityWhere = buildVisibilityWhere(ctx)
      const allVisible = await prisma.announcement.findMany({
        where: {
          deletedAt: null,
          ...visibilityWhere
        },
        orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }],
        include: {
          training: {
            select: {
              id: true,
              code: true,
              title: true,
              batchLabel: true
            }
          },
          author: {
            select: {
              id: true,
              fullName: true,
              profile: { select: { avatarUrl: true } }
            }
          },
          reads: {
            where: { userId: ctx.userId },
            select: { readAt: true }
          },
          _count: {
            select: { reads: true }
          }
        }
      })

      const mapped: AnnouncementRecord[] = allVisible.map(item => {
        const isRead = item.reads.length > 0 || item.authorId === ctx.userId
        const canManageGlobal =
          item.scope === AnnouncementScope.GLOBAL && ctx.isAdmin
        const canManageClass =
          item.scope === AnnouncementScope.CLASS &&
          (ctx.isAdmin ||
            ctx.isStaff ||
            (ctx.isTrainer &&
              Boolean(
                item.trainingId &&
                  ctx.taughtTrainingIds.includes(item.trainingId)
              )) ||
            item.authorId === ctx.userId)

        const canEdit = canManageGlobal || canManageClass
        const canDelete = canManageGlobal || canManageClass

        return {
          id: item.id,
          publicId: item.publicId,
          scope: item.scope as AnnouncementScopeKey,
          category: item.category as AnnouncementCategoryKey,
          trainingId: item.trainingId,
          training: item.training
            ? {
                id: item.training.id,
                code: item.training.code,
                title: item.training.title,
                batchLabel: item.training.batchLabel
              }
            : null,
          authorId: item.authorId,
          authorRole: item.authorRole || 'Administrator',
          author: {
            id: item.author?.id ?? 'system',
            name: item.author?.fullName ?? 'Sistem',
            avatarUrl: item.author?.profile?.avatarUrl ?? null
          },
          title: item.title,
          content: item.content,
          imageUrl: item.imageUrl ?? null,
          isPinned: item.isPinned,
          isRead,
          readCount: item._count.reads,
          scheduledAt: item.scheduledAt ? item.scheduledAt.toISOString() : null,
          expiresAt: item.expiresAt ? item.expiresAt.toISOString() : null,
          publishedAt: item.publishedAt.toISOString(),
          updatedAt: item.updatedAt.toISOString(),
          canEdit,
          canDelete
        }
      })

      const stats = {
        total: mapped.length,
        unread: mapped.filter(i => !i.isRead).length,
        global: mapped.filter(i => i.scope === 'GLOBAL').length,
        urgent: mapped.filter(
          i => i.category === 'URGENT' || i.category === 'CANCELLATION'
        ).length,
        pinned: mapped.filter(i => i.isPinned).length
      }

      const scopeFilter = filters?.scope?.trim().toUpperCase()
      const categoryFilter = filters?.category?.trim().toUpperCase()
      const trainingIdFilter = filters?.trainingId?.trim()
      const keyword = filters?.search?.trim().toLowerCase()

      const filtered = mapped.filter(item => {
        if (
          scopeFilter &&
          scopeFilter !== 'ALL' &&
          item.scope !== scopeFilter
        ) {
          return false
        }
        if (
          categoryFilter &&
          categoryFilter !== 'ALL' &&
          item.category !== categoryFilter
        ) {
          return false
        }
        if (
          trainingIdFilter &&
          trainingIdFilter !== 'ALL' &&
          item.trainingId !== trainingIdFilter
        ) {
          return false
        }
        if (filters?.unreadOnly && item.isRead) {
          return false
        }
        if (keyword) {
          const hay = [
            item.title,
            item.content,
            item.author.name,
            item.training?.title ?? '',
            item.training?.code ?? ''
          ]
            .join(' ')
            .toLowerCase()
          if (!hay.includes(keyword)) return false
        }
        return true
      })

      return {
        items: filtered,
        stats,
        trainingOptions: composerTrainingOptions,
        permissions: {
          canCreateClass:
            ctx.isAdmin ||
            ctx.isStaff ||
            (ctx.isTrainer && ctx.taughtTrainingIds.length > 0),
          canCreateGlobal: ctx.isAdmin,
          viewerRoleLabel: ctx.viewerRoleLabel
        },
        schemaReady: true
      }
    } catch (err) {
      if (isMissingTableError(err)) {
        return {
          items: [],
          stats: { total: 0, unread: 0, global: 0, urgent: 0, pinned: 0 },
          trainingOptions: composerTrainingOptions,
          permissions: {
            canCreateClass:
              ctx.isAdmin ||
              ctx.isStaff ||
              (ctx.isTrainer && ctx.taughtTrainingIds.length > 0),
            canCreateGlobal: ctx.isAdmin,
            viewerRoleLabel: ctx.viewerRoleLabel
          },
          schemaReady: false
        }
      }
      throw err
    }
  }

  static async createAnnouncement(
    userId: string,
    input: {
      scope?: string
      category?: string
      trainingId?: string | null
      title: string
      content: string
      imageUrl?: string | null
      isPinned?: boolean
      scheduledAt?: string | null
      expiresAt?: string | null
      sendNotification?: boolean
    }
  ): Promise<AnnouncementRecord> {
    const ctx = await resolveViewerContext(userId)

    const scope: AnnouncementScope =
      String(input.scope || 'CLASS')
        .trim()
        .toUpperCase() === 'GLOBAL'
        ? AnnouncementScope.GLOBAL
        : AnnouncementScope.CLASS

    if (scope === AnnouncementScope.GLOBAL && !ctx.isAdmin) {
      throw new AnnouncementServiceError(
        'Pengumuman global hanya boleh dikelola oleh Admin.',
        403
      )
    }

    if (scope === AnnouncementScope.CLASS && !ctx.isAdmin && !ctx.isStaff && !ctx.isTrainer) {
      throw new AnnouncementServiceError(
        'Anda tidak memiliki izin untuk membuat pengumuman kelas.',
        403
      )
    }

    const title = String(input.title || '').trim()
    const content = String(input.content || '').trim()

    if (!title || title.length < 3) {
      throw new AnnouncementServiceError(
        'Judul pengumuman wajib diisi minimal 3 karakter.',
        400
      )
    }

    if (!content || content.length < 5) {
      throw new AnnouncementServiceError(
        'Isi pengumuman wajib diisi minimal 5 karakter.',
        400
      )
    }

    const category = normalizeCategory(input.category)
    const imageUrl = input.imageUrl?.trim() || null
    const isPinned = Boolean(input.isPinned)
    const scheduledAt = input.scheduledAt ? new Date(input.scheduledAt) : null
    const expiresAt = input.expiresAt ? new Date(input.expiresAt) : null

    let training: { id: string; code: string; title: string; batchLabel: string | null } | null =
      null

    if (scope === AnnouncementScope.CLASS) {
      const targetTrainingId = String(input.trainingId || '').trim()
      if (!targetTrainingId) {
        throw new AnnouncementServiceError(
          'Pilih kelas / pelatihan tujuan pengumuman terlebih dahulu.',
          400
        )
      }

      if (!ctx.isAdmin && !ctx.isStaff && !ctx.taughtTrainingIds.includes(targetTrainingId)) {
        throw new AnnouncementServiceError(
          'Pelatih hanya dapat membuat pengumuman untuk kelas yang diampu.',
          403
        )
      }

      training = await prisma.training.findFirst({
        where: { id: targetTrainingId, deletedAt: null },
        select: { id: true, code: true, title: true, batchLabel: true }
      })

      if (!training) {
        throw new AnnouncementServiceError(
          'Pelatihan yang dipilih tidak ditemukan.',
          404
        )
      }
    }

    try {
      const created = await prisma.announcement.create({
        data: {
          scope,
          category: category as AnnouncementCategory,
          trainingId: training?.id ?? null,
          authorId: ctx.userId,
          authorRole: ctx.viewerRoleLabel,
          title,
          content,
          imageUrl,
          isPinned,
          scheduledAt:
            scheduledAt && !Number.isNaN(scheduledAt.getTime())
              ? scheduledAt
              : null,
          expiresAt:
            expiresAt && !Number.isNaN(expiresAt.getTime()) ? expiresAt : null
        },
        include: {
          training: {
            select: {
              id: true,
              code: true,
              title: true,
              batchLabel: true
            }
          },
          author: {
            select: {
              id: true,
              fullName: true,
              profile: { select: { avatarUrl: true } }
            }
          }
        }
      })

      // Tandai author sudah membaca pengumuman miliknya
      await prisma.announcementRead
        .create({
          data: {
            announcementId: created.id,
            userId: ctx.userId
          }
        })
        .catch(() => undefined)

      // Kirim notifikasi pendamping agar peserta/pengguna tetap mendapat alert
      if (input.sendNotification !== false) {
        const notifStyle = getCategoryNotificationStyle(category)
        const subtitlePreview =
          content.length > 140 ? `${content.slice(0, 137)}...` : content

        if (scope === AnnouncementScope.GLOBAL) {
          void NotificationService.create({
            scope: 'GLOBAL',
            category: 'SYSTEM_ANNOUNCEMENT',
            title: `[Pengumuman Global] ${title}`,
            subtitle: subtitlePreview,
            href: '/participant/announcements',
            hrefByPanel: {
              admin: '/admin/announcements',
              staff: '/staff/announcements',
              trainer: '/trainer/announcements',
              participant: '/participant/announcements'
            },
            avatarIcon: notifStyle.icon,
            avatarColor: notifStyle.color,
            broadcastToSystemChannels: true
          }).catch(err =>
            console.error('[ANNOUNCEMENT_GLOBAL_NOTIF_ERROR]:', err)
          )
        } else if (training) {
          const [participants, registrations, instructors] = await Promise.all([
            prisma.trainingParticipant.findMany({
              where: { trainingId: training.id },
              select: { userId: true }
            }),
            prisma.trainingRegistration.findMany({
              where: {
                trainingId: training.id,
                registrationStatus: RegistrationStatus.APPROVED
              },
              select: { userId: true }
            }),
            prisma.trainingInstructor.findMany({
              where: { trainingId: training.id },
              select: { trainerProfile: { select: { userId: true } } }
            })
          ])

          const recipientSet = new Set<string>([
            ...participants.map(p => p.userId),
            ...registrations.map(r => r.userId),
            ...instructors.map(i => i.trainerProfile.userId)
          ])
          recipientSet.delete(ctx.userId)

          const targetUserIds = Array.from(recipientSet)
          if (targetUserIds.length > 0) {
            void NotificationService.create({
              scope: 'USERS',
              userIds: targetUserIds,
              category: 'CLASS_ANNOUNCEMENT',
              title: `[${training.title}] ${title}`,
              subtitle: subtitlePreview,
              href: '/participant/announcements',
              hrefByPanel: {
                admin: '/admin/announcements',
                staff: '/staff/announcements',
                trainer: '/trainer/announcements',
                participant: '/participant/announcements'
              },
              avatarIcon: notifStyle.icon,
              avatarColor: notifStyle.color
            }).catch(err =>
              console.error('[ANNOUNCEMENT_CLASS_NOTIF_ERROR]:', err)
            )
          }
        }
      }

      await ActivityLogService.record({
        userId: ctx.userId,
        actorName: ctx.fullName,
        module: 'ANNOUNCEMENT',
        action:
          scope === AnnouncementScope.GLOBAL
            ? 'CREATE_GLOBAL_ANNOUNCEMENT'
            : 'CREATE_CLASS_ANNOUNCEMENT',
        description: `Membuat pengumuman ${scope === 'GLOBAL' ? 'global' : `kelas (${training?.title ?? ''})`}: "${title}".`,
        targetType: 'Announcement',
        targetId: created.id,
        targetName: title,
        status: 'SUCCESS'
      }).catch(() => undefined)

      return {
        id: created.id,
        publicId: created.publicId,
        scope: created.scope as AnnouncementScopeKey,
        category: created.category as AnnouncementCategoryKey,
        trainingId: created.trainingId,
        training: created.training,
        authorId: created.authorId,
        authorRole: created.authorRole || ctx.viewerRoleLabel,
        author: {
          id: created.author?.id ?? ctx.userId,
          name: created.author?.fullName ?? ctx.fullName,
          avatarUrl: created.author?.profile?.avatarUrl ?? ctx.avatarUrl
        },
        title: created.title,
        content: created.content,
        imageUrl: created.imageUrl ?? null,
        isPinned: created.isPinned,
        isRead: true,
        readCount: 1,
        scheduledAt: created.scheduledAt
          ? created.scheduledAt.toISOString()
          : null,
        expiresAt: created.expiresAt ? created.expiresAt.toISOString() : null,
        publishedAt: created.publishedAt.toISOString(),
        updatedAt: created.updatedAt.toISOString(),
        canEdit: true,
        canDelete: true
      }
    } catch (err) {
      if (isMissingTableError(err)) {
        throw new AnnouncementServiceError(
          'Tabel database pengumuman belum tersedia. Jalankan "npx prisma db push" terlebih dahulu.',
          503
        )
      }
      throw err
    }
  }

  static async updateAnnouncement(
    userId: string,
    id: string,
    input: {
      scope?: string
      category?: string
      trainingId?: string | null
      title?: string
      content?: string
      imageUrl?: string | null
      isPinned?: boolean
      scheduledAt?: string | null
      expiresAt?: string | null
    }
  ): Promise<AnnouncementRecord> {
    const ctx = await resolveViewerContext(userId)

    const existing = await prisma.announcement.findFirst({
      where: { id, deletedAt: null }
    })

    if (!existing) {
      throw new AnnouncementServiceError('Pengumuman tidak ditemukan.', 404)
    }

    if (existing.scope === AnnouncementScope.GLOBAL && !ctx.isAdmin) {
      throw new AnnouncementServiceError(
        'Pengumuman global hanya dapat diubah oleh Admin.',
        403
      )
    }

    if (
      existing.scope === AnnouncementScope.CLASS &&
      !ctx.isAdmin &&
      !ctx.isStaff &&
      !(
        ctx.isTrainer &&
        existing.trainingId &&
        ctx.taughtTrainingIds.includes(existing.trainingId)
      ) &&
      existing.authorId !== ctx.userId
    ) {
      throw new AnnouncementServiceError(
        'Anda tidak memiliki izin untuk mengubah pengumuman ini.',
        403
      )
    }

    const nextScope =
      input.scope !== undefined
        ? String(input.scope).toUpperCase() === 'GLOBAL'
          ? AnnouncementScope.GLOBAL
          : AnnouncementScope.CLASS
        : existing.scope

    if (nextScope === AnnouncementScope.GLOBAL && !ctx.isAdmin) {
      throw new AnnouncementServiceError(
        'Hanya Admin yang boleh mengubah pengumuman menjadi Global.',
        403
      )
    }

    const nextTrainingId =
      nextScope === AnnouncementScope.GLOBAL
        ? null
        : input.trainingId !== undefined
          ? String(input.trainingId || '').trim() || null
          : existing.trainingId

    if (nextScope === AnnouncementScope.CLASS && !nextTrainingId) {
      throw new AnnouncementServiceError(
        'Pelatihan tujuan wajib dipilih untuk pengumuman kelas.',
        400
      )
    }

    const nextTitle =
      input.title !== undefined ? String(input.title).trim() : existing.title
    const nextContent =
      input.content !== undefined
        ? String(input.content).trim()
        : existing.content

    if (!nextTitle || nextTitle.length < 3) {
      throw new AnnouncementServiceError(
        'Judul pengumuman wajib diisi minimal 3 karakter.',
        400
      )
    }

    if (!nextContent || nextContent.length < 5) {
      throw new AnnouncementServiceError(
        'Isi pengumuman wajib diisi minimal 5 karakter.',
        400
      )
    }

    const scheduledAt =
      input.scheduledAt !== undefined
        ? input.scheduledAt
          ? new Date(input.scheduledAt)
          : null
        : existing.scheduledAt

    const expiresAt =
      input.expiresAt !== undefined
        ? input.expiresAt
          ? new Date(input.expiresAt)
          : null
        : existing.expiresAt

    const updated = await prisma.announcement.update({
      where: { id: existing.id },
      data: {
        scope: nextScope,
        category:
          input.category !== undefined
            ? (normalizeCategory(input.category) as AnnouncementCategory)
            : existing.category,
        trainingId: nextTrainingId,
        title: nextTitle,
        content: nextContent,
        imageUrl:
          input.imageUrl !== undefined
            ? input.imageUrl?.trim() || null
            : existing.imageUrl,
        isPinned:
          typeof input.isPinned === 'boolean'
            ? input.isPinned
            : existing.isPinned,
        scheduledAt:
          scheduledAt && !Number.isNaN(scheduledAt.getTime())
            ? scheduledAt
            : null,
        expiresAt:
          expiresAt && !Number.isNaN(expiresAt.getTime()) ? expiresAt : null
      },
      include: {
        training: {
          select: {
            id: true,
            code: true,
            title: true,
            batchLabel: true
          }
        },
        author: {
          select: {
            id: true,
            fullName: true,
            profile: { select: { avatarUrl: true } }
          }
        },
        reads: {
          where: { userId: ctx.userId },
          select: { readAt: true }
        },
        _count: {
          select: { reads: true }
        }
      }
    })

    await ActivityLogService.record({
      userId: ctx.userId,
      actorName: ctx.fullName,
      module: 'ANNOUNCEMENT',
      action: 'UPDATE_ANNOUNCEMENT',
      description: `Memperbarui pengumuman "${updated.title}".`,
      targetType: 'Announcement',
      targetId: updated.id,
      targetName: updated.title,
      status: 'SUCCESS'
    }).catch(() => undefined)

    return {
      id: updated.id,
      publicId: updated.publicId,
      scope: updated.scope as AnnouncementScopeKey,
      category: updated.category as AnnouncementCategoryKey,
      trainingId: updated.trainingId,
      training: updated.training,
      authorId: updated.authorId,
      authorRole: updated.authorRole || 'Administrator',
      author: {
        id: updated.author?.id ?? 'system',
        name: updated.author?.fullName ?? 'Sistem',
        avatarUrl: updated.author?.profile?.avatarUrl ?? null
      },
      title: updated.title,
      content: updated.content,
      imageUrl: updated.imageUrl ?? null,
      isPinned: updated.isPinned,
      isRead: updated.reads.length > 0 || updated.authorId === ctx.userId,
      readCount: updated._count.reads,
      scheduledAt: updated.scheduledAt ? updated.scheduledAt.toISOString() : null,
      expiresAt: updated.expiresAt ? updated.expiresAt.toISOString() : null,
      publishedAt: updated.publishedAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
      canEdit: true,
      canDelete: true
    }
  }

  static async deleteAnnouncement(userId: string, id: string): Promise<void> {
    const ctx = await resolveViewerContext(userId)

    const existing = await prisma.announcement.findFirst({
      where: { id, deletedAt: null }
    })

    if (!existing) {
      throw new AnnouncementServiceError('Pengumuman tidak ditemukan.', 404)
    }

    if (existing.scope === AnnouncementScope.GLOBAL && !ctx.isAdmin) {
      throw new AnnouncementServiceError(
        'Pengumuman global hanya dapat dihapus oleh Admin.',
        403
      )
    }

    if (
      existing.scope === AnnouncementScope.CLASS &&
      !ctx.isAdmin &&
      !ctx.isStaff &&
      !(
        ctx.isTrainer &&
        existing.trainingId &&
        ctx.taughtTrainingIds.includes(existing.trainingId)
      ) &&
      existing.authorId !== ctx.userId
    ) {
      throw new AnnouncementServiceError(
        'Anda tidak memiliki izin untuk menghapus pengumuman ini.',
        403
      )
    }

    await prisma.announcement.update({
      where: { id: existing.id },
      data: { deletedAt: new Date() }
    })

    await ActivityLogService.record({
      userId: ctx.userId,
      actorName: ctx.fullName,
      module: 'ANNOUNCEMENT',
      action: 'DELETE_ANNOUNCEMENT',
      description: `Menghapus pengumuman "${existing.title}".`,
      targetType: 'Announcement',
      targetId: existing.id,
      targetName: existing.title,
      status: 'SUCCESS'
    }).catch(() => undefined)
  }

  static async markAsRead(userId: string, announcementId: string) {
    try {
      await prisma.announcementRead.upsert({
        where: {
          announcementId_userId: {
            announcementId,
            userId
          }
        },
        update: { readAt: new Date() },
        create: { announcementId, userId }
      })
    } catch (err) {
      if (!isMissingTableError(err)) throw err
    }
  }

  static async markAllAsRead(userId: string) {
    const ctx = await resolveViewerContext(userId)
    try {
      const visible = await prisma.announcement.findMany({
        where: {
          deletedAt: null,
          ...buildVisibilityWhere(ctx)
        },
        select: { id: true }
      })

      if (visible.length === 0) return

      await prisma.announcementRead.createMany({
        data: visible.map(item => ({
          announcementId: item.id,
          userId: ctx.userId
        })),
        skipDuplicates: true
      })
    } catch (err) {
      if (!isMissingTableError(err)) throw err
    }
  }
}
