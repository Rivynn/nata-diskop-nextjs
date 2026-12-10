import { prisma } from '@/libs/prisma'
import type { Prisma } from '@/generated/prisma/client'
import { SystemIntegrationError } from '@/services/system-integrations.service'
import type { RequestMeta } from '@/services/auth.service'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import { NotificationService } from '@/services/notification.service'

export type InquiryStatus = 'NEW' | 'READ' | 'REPLIED' | 'ARCHIVED' | 'SPAM'
export type BanTargetType = 'EMAIL' | 'IP' | 'BOTH'
export type BanDurationOption = 'NONE' | '24H' | '7D' | '30D' | 'PERMANENT'

const VALID_STATUSES = new Set<InquiryStatus>(['NEW', 'READ', 'REPLIED', 'ARCHIVED', 'SPAM'])
const VALID_BAN_TARGETS = new Set<BanTargetType>(['EMAIL', 'IP', 'BOTH'])
const VALID_BAN_DURATIONS = new Set<BanDurationOption>(['NONE', '24H', '7D', '30D', 'PERMANENT'])

export type ContactInquiryDTO = {
  id: string
  publicId: string
  fullName: string
  email: string
  message: string
  status: InquiryStatus
  spamScore: number
  spamReasons: string[]
  adminNotes: string | null
  ipAddress: string | null
  userAgent: string | null
  isBanned: boolean
  bannedEmail: boolean
  bannedIp: boolean
  banExpiresAt: string | null
  createdAt: string
  updatedAt: string
}

type ContactInquiryRow = {
  id: string
  publicId: string
  fullName: string
  email: string
  message: string
  status: string
  spamScore?: number
  spamReasons?: unknown
  adminNotes: string | null
  ipAddress: string | null
  userAgent: string | null
  createdAt: Date
  updatedAt: Date
}

type ContactInquiryBanRow = {
  id: string
  target: string
  email: string | null
  ipAddress: string | null
  reason: string | null
  expiresAt: Date | null
  isActive: boolean
  createdAt: Date
}

type ActorContext = {
  userId: string
  roles: string[]
  isAdmin: boolean
  canDelete: boolean
}

const SPAM_KEYWORDS = [
  'slot gacor',
  'judol',
  'casino',
  'poker',
  'viagra',
  'crypto airdrop',
  'free money',
  'earn $$$',
  'backlink',
  'seo service',
  'adult dating'
]

const DISPOSABLE_EMAIL_DOMAINS = [
  'mailinator.com',
  'tempmail.com',
  '10minutemail.com',
  'guerrillamail.com',
  'yopmail.com',
  'throwaway.email'
]

export function detectContactSpam(input: {
  fullName: string
  email: string
  message: string
  honeypot?: string | null
  recentCountFromSender?: number
}): { isSpam: boolean; score: number; reasons: string[] } {
  const reasons: string[] = []
  let score = 0

  if (input.honeypot && input.honeypot.trim().length > 0) {
    score += 100
    reasons.push('Honeypot field terisi (bot)')
  }

  const domain = input.email.trim().toLowerCase().split('@')[1] || ''
  if (DISPOSABLE_EMAIL_DOMAINS.includes(domain)) {
    score += 45
    reasons.push('Domain email sementara (disposable)')
  }

  const msg = input.message.trim()
  const lowerMsg = msg.toLowerCase()

  const urlMatches = msg.match(/https?:\/\/|www\./gi) || []
  if (urlMatches.length >= 3) {
    score += 50
    reasons.push(`Terlalu banyak tautan (${urlMatches.length} link)`)
  }

  const matchedKeywords = SPAM_KEYWORDS.filter(kw => lowerMsg.includes(kw))
  if (matchedKeywords.length > 0) {
    score += 60
    reasons.push(`Mengandung kata kunci spam (${matchedKeywords.join(', ')})`)
  }

  if (msg.length > 20 && msg === msg.toUpperCase() && /[A-Z]/.test(msg)) {
    score += 25
    reasons.push('Pesan seluruhnya huruf kapital')
  }

  if ((input.recentCountFromSender ?? 0) >= 3) {
    score += 50
    reasons.push('Pengiriman berulang dalam waktu singkat')
  }

  return {
    isSpam: score >= 50,
    score,
    reasons
  }
}

function computeBanExpiresAt(duration: BanDurationOption, now: Date = new Date()): Date | null {
  switch (duration) {
    case '24H':
      return new Date(now.getTime() + 24 * 60 * 60 * 1000)
    case '7D':
      return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
    case '30D':
      return new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
    case 'PERMANENT':
    case 'NONE':
    default:
      return null
  }
}

function normalizeStatus(raw: unknown): InquiryStatus {
  const val = String(raw ?? '').trim().toUpperCase() as InquiryStatus

  return VALID_STATUSES.has(val) ? val : 'NEW'
}

function toDTO(
  row: ContactInquiryRow,
  banState?: {
    isBanned: boolean
    bannedEmail: boolean
    bannedIp: boolean
    banExpiresAt: string | null
  }
): ContactInquiryDTO {
  const parsedReasons = Array.isArray(row.spamReasons)
    ? row.spamReasons.map(r => String(r))
    : []

  return {
    id: row.id,
    publicId: row.publicId,
    fullName: row.fullName,
    email: row.email,
    message: row.message,
    status: normalizeStatus(row.status),
    spamScore: typeof row.spamScore === 'number' ? row.spamScore : 0,
    spamReasons: parsedReasons,
    adminNotes: row.adminNotes ?? null,
    ipAddress: row.ipAddress ?? null,
    userAgent: row.userAgent ?? null,
    isBanned: banState?.isBanned ?? false,
    bannedEmail: banState?.bannedEmail ?? false,
    bannedIp: banState?.bannedIp ?? false,
    banExpiresAt: banState?.banExpiresAt ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString()
  }
}

function getInquiryDelegate() {
  const client = prisma as unknown as {
    contactInquiry?: {
      findMany?: (args?: Record<string, unknown>) => Promise<ContactInquiryRow[]>
      findUnique?: (args: Record<string, unknown>) => Promise<ContactInquiryRow | null>
      count?: (args?: Record<string, unknown>) => Promise<number>
      create?: (args: Record<string, unknown>) => Promise<ContactInquiryRow>
      update?: (args: Record<string, unknown>) => Promise<ContactInquiryRow>
      updateMany?: (args: Record<string, unknown>) => Promise<unknown>
      delete?: (args: Record<string, unknown>) => Promise<ContactInquiryRow>
    }
    contactInquiryBan?: {
      findMany?: (args?: Record<string, unknown>) => Promise<ContactInquiryBanRow[]>
      findFirst?: (args?: Record<string, unknown>) => Promise<ContactInquiryBanRow | null>
      create?: (args: Record<string, unknown>) => Promise<ContactInquiryBanRow>
      updateMany?: (args: Record<string, unknown>) => Promise<{ count: number }>
    }
  }

  return {
    inquiry: client.contactInquiry,
    ban: client.contactInquiryBan
  }
}

async function findNotificationsByInquiryId(inquiryId: string) {
  const candidates = await prisma.notification.findMany({
    where: {
      category: 'CONTACT_INQUIRY'
    },
    select: { id: true, metadata: true }
  })

  return candidates.filter(n => {
    if (!n.metadata || typeof n.metadata !== 'object' || Array.isArray(n.metadata)) {
      return false
    }

    return (n.metadata as Record<string, unknown>).inquiryId === inquiryId
  })
}

async function markInquiryNotificationsResolved(inquiryId: string, nextStatus: string) {
  const relatedNotifs = await findNotificationsByInquiryId(inquiryId)
  if (relatedNotifs.length === 0) return

  const now = new Date()
  const notifIds = relatedNotifs.map(n => n.id)

  await Promise.all([
    prisma.notificationReceipt.updateMany({
      where: {
        notificationId: { in: notifIds },
        readAt: null
      },
      data: {
        readAt: now
      }
    }),
    ...relatedNotifs.map(n => {
      const prevMeta =
        n.metadata && typeof n.metadata === 'object' && !Array.isArray(n.metadata)
          ? (n.metadata as Record<string, unknown>)
          : {}

      return prisma.notification.update({
        where: { id: n.id },
        data: {
          metadata: {
            ...prevMeta,
            inquiryStatus: nextStatus,
            handledAt: now.toISOString()
          } as Prisma.InputJsonValue
        }
      })
    })
  ])
}

async function resetInquiryNotificationsToNew(inquiryId: string) {
  const relatedNotifs = await findNotificationsByInquiryId(inquiryId)
  if (relatedNotifs.length === 0) return

  const notifIds = relatedNotifs.map(n => n.id)

  await Promise.all([
    prisma.notificationReceipt.updateMany({
      where: {
        notificationId: { in: notifIds }
      },
      data: {
        readAt: null,
        dismissedAt: null
      }
    }),
    ...relatedNotifs.map(n => {
      const prevMeta =
        n.metadata && typeof n.metadata === 'object' && !Array.isArray(n.metadata)
          ? (n.metadata as Record<string, unknown>)
          : {}

      return prisma.notification.update({
        where: { id: n.id },
        data: {
          metadata: {
            ...prevMeta,
            inquiryStatus: 'NEW',
            handledAt: null
          } as Prisma.InputJsonValue
        }
      })
    })
  ])
}

async function resolveActorContext(): Promise<ActorContext> {
  const userId = await getAuthenticatedUserId()

  if (!userId) {
    throw new SystemIntegrationError('Sesi tidak valid. Silakan login terlebih dahulu.', 401)
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      isActive: true,
      deletedAt: true,
      roles: {
        select: {
          role: {
            select: {
              name: true,
              isActive: true
            }
          }
        }
      }
    }
  })

  if (!user || !user.isActive || user.deletedAt) {
    throw new SystemIntegrationError('Akun pengguna tidak aktif atau tidak ditemukan.', 403)
  }

  const roles = user.roles
    .filter(ur => ur.role?.isActive)
    .map(ur => String(ur.role.name).toUpperCase())

  const isAdmin = roles.includes('ADMIN')
  const isEmployee = roles.includes('PEGAWAI') || roles.includes('EMPLOYEE') || roles.includes('STAFF')

  if (!isAdmin && !isEmployee) {
    throw new SystemIntegrationError('Anda tidak memiliki akses ke fitur pesan masuk.', 403)
  }

  return {
    userId: user.id,
    roles,
    isAdmin,
    canDelete: isAdmin
  }
}

export class ContactInquiryService {
  static async requireStaffOrAdmin(): Promise<ActorContext> {
    return resolveActorContext()
  }

  static async isSenderBanned(params: { email?: string | null; ipAddress?: string | null }) {
    const { ban } = getInquiryDelegate()
    if (!ban?.findFirst) {
      return { banned: false, ban: null }
    }

    const now = new Date()
    const cleanEmail = params.email?.trim().toLowerCase() || null
    const cleanIp = params.ipAddress?.trim() || null

    const orConditions: Array<Record<string, unknown>> = []
    if (cleanEmail) orConditions.push({ email: cleanEmail })
    if (cleanIp) orConditions.push({ ipAddress: cleanIp })

    if (orConditions.length === 0) {
      return { banned: false, ban: null }
    }

    const activeBan = await ban.findFirst({
      where: {
        isActive: true,
        OR: orConditions,
        AND: [
          {
            OR: [{ expiresAt: null }, { expiresAt: { gt: now } }]
          }
        ]
      },
      orderBy: { createdAt: 'desc' }
    })

    return {
      banned: Boolean(activeBan),
      ban: activeBan
    }
  }

  static async listInquiries(params?: {
    id?: string
    status?: string
    search?: string
  }): Promise<{
    items: ContactInquiryDTO[]
    canDelete: boolean
  }> {
    const actor = await resolveActorContext()
    const { inquiry, ban } = getInquiryDelegate()

    if (!inquiry?.findMany) {
      throw new SystemIntegrationError(
        'Model database ContactInquiry belum siap. Jalankan prisma generate dan db push terlebih dahulu.',
        500
      )
    }

    const where: Record<string, unknown> = {}

    const idParam = String(params?.id ?? '').trim()
    if (idParam) {
      where.id = idParam
    }

    const statusParam = String(params?.status ?? '').trim().toUpperCase()
    if (statusParam && statusParam !== 'ALL' && VALID_STATUSES.has(statusParam as InquiryStatus)) {
      where.status = statusParam
    }

    const searchParam = String(params?.search ?? '').trim()
    if (searchParam) {
      where.OR = [
        { id: { contains: searchParam } },
        { fullName: { contains: searchParam } },
        { email: { contains: searchParam } },
        { ipAddress: { contains: searchParam } },
        { message: { contains: searchParam } },
        { publicId: { contains: searchParam } }
      ]
    }

    const now = new Date()
    const [rows, activeBans] = await Promise.all([
      inquiry.findMany({
        where,
        orderBy: { createdAt: 'desc' }
      }),
      ban?.findMany
        ? ban.findMany({
          where: {
            isActive: true,
            OR: [{ expiresAt: null }, { expiresAt: { gt: now } }]
          },
          orderBy: { createdAt: 'desc' }
        })
        : Promise.resolve([])
    ])

    const items = rows.map(row => {
      const emailLower = row.email.trim().toLowerCase()
      const ipClean = row.ipAddress?.trim() || null

      const matchedEmailBan = activeBans.find(
        b => b.email && b.email.trim().toLowerCase() === emailLower
      )
      const matchedIpBan = ipClean
        ? activeBans.find(b => b.ipAddress && b.ipAddress.trim() === ipClean)
        : undefined

      const latestBan = matchedEmailBan || matchedIpBan

      return toDTO(row, {
        isBanned: Boolean(matchedEmailBan || matchedIpBan),
        bannedEmail: Boolean(matchedEmailBan),
        bannedIp: Boolean(matchedIpBan),
        banExpiresAt: latestBan?.expiresAt ? latestBan.expiresAt.toISOString() : null
      })
    })

    return {
      items,
      canDelete: actor.canDelete
    }
  }

  static async createPublicInquiry(
    input: { fullName?: unknown; email?: unknown; message?: unknown; honeypot?: unknown },
    meta: RequestMeta = {}
  ): Promise<ContactInquiryDTO> {
    const { inquiry } = getInquiryDelegate()

    if (!inquiry?.create) {
      throw new SystemIntegrationError(
        'Layanan pesan masuk belum siap. Silakan coba beberapa saat lagi.',
        500
      )
    }

    const fullName = String(input.fullName ?? '').trim()
    const email = String(input.email ?? '').trim().toLowerCase()
    const message = String(input.message ?? '').trim()
    const honeypot = input.honeypot ? String(input.honeypot) : null
    const ipAddress = meta.ipAddress?.trim() || null

    if (!fullName || fullName.length < 2) {
      throw new SystemIntegrationError('Nama lengkap wajib diisi (minimal 2 karakter).', 400)
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new SystemIntegrationError('Format alamat email tidak valid.', 400)
    }

    if (!message || message.length < 5) {
      throw new SystemIntegrationError('Pesan atau kebutuhan wajib diisi (minimal 5 karakter).', 400)
    }

    // 1. Cek apakah email atau IP sedang di-ban
    const banCheck = await this.isSenderBanned({ email, ipAddress })
    if (banCheck.banned) {
      throw new SystemIntegrationError(
        'Pengiriman pesan dari email atau alamat IP ini sedang diblokir sementara/permanen.',
        403
      )
    }

    // 2. Cek frekuensi pengiriman 15 menit terakhir & deteksi spam otomatis sebelum masuk DB
    const windowStart = new Date(Date.now() - 15 * 60 * 1000)
    const recentCount = inquiry.count
      ? await inquiry.count({
        where: {
          createdAt: { gte: windowStart },
          OR: [{ email }, ...(ipAddress ? [{ ipAddress }] : [])]
        }
      })
      : 0

    const spamCheck = detectContactSpam({
      fullName,
      email,
      message,
      honeypot,
      recentCountFromSender: recentCount
    })

    if (spamCheck.isSpam) {
      throw new SystemIntegrationError(
        'Pesan Anda terdeteksi sebagai spam oleh sistem dan tidak dapat dikirim.',
        422
      )
    }

    const created = await inquiry.create({
      data: {
        fullName,
        email,
        message,
        status: 'NEW',
        spamScore: spamCheck.score,
        spamReasons: spamCheck.reasons.length > 0 ? spamCheck.reasons : undefined,
        ipAddress,
        userAgent: meta.userAgent ?? null
      }
    })

    const preview = message.length > 100 ? `${message.slice(0, 100).trim()}...` : message
    const encodedId = encodeURIComponent(created.id)
    const adminInquiryHref = `/admin/cms/contact-inquiries?id=${encodedId}`
    const employeeInquiryHref = `/employee/cms/contact-inquiries?id=${encodedId}`

    await Promise.allSettled([
      NotificationService.create({
        scope: 'ROLE',
        targetRole: 'ADMIN',
        category: 'CONTACT_INQUIRY',
        title: `Pesan Masuk Formulir Kontak — ${fullName}`,
        subtitle: `Pengirim: ${email} • "${preview}" (Menunggu tindak lanjut)`,
        href: adminInquiryHref,
        hrefByPanel: {
          admin: adminInquiryHref,
          employee: employeeInquiryHref
        },
        avatarIcon: 'tabler-message-report',
        avatarColor: 'warning',
        metadata: {
          inquiryId: created.id,
          inquiryStatus: 'NEW'
        }
      }),
      NotificationService.create({
        scope: 'ROLE',
        targetRole: 'PEGAWAI',
        category: 'CONTACT_INQUIRY',
        title: `Pesan Masuk Formulir Kontak — ${fullName}`,
        subtitle: `Pengirim: ${email} • "${preview}" (Menunggu tindak lanjut)`,
        href: employeeInquiryHref,
        hrefByPanel: {
          admin: adminInquiryHref,
          employee: employeeInquiryHref
        },
        avatarIcon: 'tabler-message-report',
        avatarColor: 'warning',
        metadata: {
          inquiryId: created.id,
          inquiryStatus: 'NEW'
        }
      })
    ])

    return toDTO(created)
  }

  static async updateInquiry(
    id: string,
    input: { status?: unknown; adminNotes?: unknown },
    meta: RequestMeta = {}
  ): Promise<ContactInquiryDTO> {
    const actor = await resolveActorContext()
    const { inquiry } = getInquiryDelegate()

    if (!inquiry?.findUnique || !inquiry?.update) {
      throw new SystemIntegrationError(
        'Model database ContactInquiry belum siap. Jalankan prisma generate dan db push terlebih dahulu.',
        500
      )
    }

    const cleanId = String(id ?? '').trim()

    if (!cleanId) {
      throw new SystemIntegrationError('ID pesan masuk tidak valid.', 400)
    }

    const existing = await inquiry.findUnique({
      where: { id: cleanId }
    })

    if (!existing) {
      throw new SystemIntegrationError('Data pesan masuk tidak ditemukan.', 404)
    }

    const updateData: Record<string, unknown> = {}

    if (input.status !== undefined) {
      const nextStatus = String(input.status ?? '').trim().toUpperCase()

      if (!VALID_STATUSES.has(nextStatus as InquiryStatus)) {
        throw new SystemIntegrationError('Status pesan tidak valid.', 400)
      }

      updateData.status = nextStatus
    }

    if (input.adminNotes !== undefined) {
      if (input.adminNotes === null) {
        updateData.adminNotes = null
      } else {
        const trimmedNotes = String(input.adminNotes).trim()

        updateData.adminNotes = trimmedNotes ? trimmedNotes : null
      }
    }

    if (Object.keys(updateData).length === 0) {
      return toDTO(existing)
    }

    const updated = await prisma.$transaction(async tx => {
      const txClient = tx as unknown as {
        contactInquiry: {
          update: (args: Record<string, unknown>) => Promise<ContactInquiryRow>
        }
      }

      const record = await txClient.contactInquiry.update({
        where: { id: cleanId },
        data: updateData
      })

      await tx.activityLog.create({
        data: {
          userId: actor.userId,
          action: 'CONTACT_INQUIRY_UPDATED',
          module: 'CMS_CONTACT_INQUIRIES',
          targetType: 'ContactInquiry',
          targetId: cleanId,
          targetName: existing.fullName,
          description: `Memperbarui pesan masuk dari ${existing.fullName} (${existing.email})`,
          metadata: {
            previousStatus: existing.status,
            nextStatus: record.status,
            hasAdminNotes: Boolean(record.adminNotes)
          } as unknown as Prisma.InputJsonValue,
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null
        }
      })

      return record
    })

    if (existing.status === 'NEW' && updated.status !== 'NEW') {
      await markInquiryNotificationsResolved(cleanId, updated.status)
    } else if (existing.status !== 'NEW' && updated.status === 'NEW') {
      await resetInquiryNotificationsToNew(cleanId)
    }

    return toDTO(updated)
  }

  static async markAsSpam(id: string, meta: RequestMeta = {}): Promise<ContactInquiryDTO> {
    return this.updateInquiry(id, { status: 'SPAM' }, meta)
  }

  static async banSender(
    input: {
      inquiryId?: unknown
      target?: unknown
      email?: unknown
      ipAddress?: unknown
      duration?: unknown
      reason?: unknown
    },
    meta: RequestMeta = {}
  ) {
    const actor = await resolveActorContext()
    const { ban } = getInquiryDelegate()

    if (!ban?.create) {
      throw new SystemIntegrationError(
        'Model database ContactInquiryBan belum siap. Jalankan prisma generate dan db push terlebih dahulu.',
        500
      )
    }

    const targetRaw = String(input.target ?? 'EMAIL').trim().toUpperCase() as BanTargetType
    if (!VALID_BAN_TARGETS.has(targetRaw)) {
      throw new SystemIntegrationError('Target pemblokiran tidak valid.', 400)
    }

    const durationRaw = String(input.duration ?? 'NONE').trim().toUpperCase() as BanDurationOption
    const duration: BanDurationOption = VALID_BAN_DURATIONS.has(durationRaw) ? durationRaw : 'NONE'
    const expiresAt = computeBanExpiresAt(duration)

    const emailNormalized = input.email ? String(input.email).trim().toLowerCase() : null
    const ipClean = input.ipAddress ? String(input.ipAddress).trim() : null
    const inquiryId = input.inquiryId ? String(input.inquiryId).trim() : null
    const reason = input.reason ? String(input.reason).trim() : null

    if ((targetRaw === 'EMAIL' || targetRaw === 'BOTH') && !emailNormalized) {
      throw new SystemIntegrationError('Alamat email wajib tersedia untuk memblokir email.', 400)
    }

    if ((targetRaw === 'IP' || targetRaw === 'BOTH') && !ipClean) {
      throw new SystemIntegrationError('Alamat IP wajib tersedia untuk memblokir IP.', 400)
    }

    const createdBan = await prisma.$transaction(async tx => {
      const txClient = tx as unknown as {
        contactInquiryBan: {
          create: (args: Record<string, unknown>) => Promise<ContactInquiryBanRow>
        }
        contactInquiry: {
          updateMany: (args: Record<string, unknown>) => Promise<unknown>
        }
      }

      const banRow = await txClient.contactInquiryBan.create({
        data: {
          target: targetRaw,
          email: targetRaw === 'IP' ? null : emailNormalized,
          ipAddress: targetRaw === 'EMAIL' ? null : ipClean,
          reason: reason || 'Diblokir oleh admin dari menu Pesan Masuk',
          expiresAt,
          isActive: true,
          createdById: actor.userId
        }
      })

      if (inquiryId) {
        await txClient.contactInquiry.updateMany({
          where: { id: inquiryId },
          data: { status: 'SPAM' }
        })
      }

      await tx.activityLog.create({
        data: {
          userId: actor.userId,
          action: 'CONTACT_INQUIRY_BANNED',
          module: 'CMS_CONTACT_INQUIRIES',
          targetType: 'ContactInquiryBan',
          targetId: banRow.id,
          targetName: emailNormalized || ipClean || 'Pengirim',
          description: `Memblokir pengirim pesan masuk (${targetRaw}, durasi: ${duration})`,
          metadata: {
            target: targetRaw,
            email: banRow.email,
            ipAddress: banRow.ipAddress,
            duration,
            expiresAt: expiresAt ? expiresAt.toISOString() : null,
            reason: banRow.reason
          } as unknown as Prisma.InputJsonValue,
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null
        }
      })

      return banRow
    })

    if (inquiryId) {
      await markInquiryNotificationsResolved(inquiryId, 'SPAM')
    }

    return {
      id: createdBan.id,
      target: createdBan.target,
      email: createdBan.email,
      ipAddress: createdBan.ipAddress,
      reason: createdBan.reason,
      expiresAt: createdBan.expiresAt ? createdBan.expiresAt.toISOString() : null,
      isActive: createdBan.isActive
    }
  }

  static async unbanSender(
    input: {
      target?: unknown
      email?: unknown
      ipAddress?: unknown
    },
    meta: RequestMeta = {}
  ) {
    const actor = await resolveActorContext()
    const { ban } = getInquiryDelegate()

    if (!ban?.updateMany) {
      throw new SystemIntegrationError(
        'Model database ContactInquiryBan belum siap. Jalankan prisma generate dan db push terlebih dahulu.',
        500
      )
    }

    const targetRaw = input.target
      ? (String(input.target).trim().toUpperCase() as BanTargetType)
      : undefined
    const emailNormalized = input.email ? String(input.email).trim().toLowerCase() : null
    const ipClean = input.ipAddress ? String(input.ipAddress).trim() : null

    const orConditions: Array<Record<string, unknown>> = []
    if (targetRaw !== 'IP' && emailNormalized) {
      orConditions.push({ email: emailNormalized })
    }
    if (targetRaw !== 'EMAIL' && ipClean) {
      orConditions.push({ ipAddress: ipClean })
    }

    if (orConditions.length === 0) {
      throw new SystemIntegrationError('Email atau IP yang akan dibuka blokirnya tidak valid.', 400)
    }

    const result = await prisma.$transaction(async tx => {
      const txClient = tx as unknown as {
        contactInquiryBan: {
          updateMany: (args: Record<string, unknown>) => Promise<{ count: number }>
        }
      }

      const updated = await txClient.contactInquiryBan.updateMany({
        where: {
          isActive: true,
          OR: orConditions
        },
        data: {
          isActive: false
        }
      })

      await tx.activityLog.create({
        data: {
          userId: actor.userId,
          action: 'CONTACT_INQUIRY_UNBANNED',
          module: 'CMS_CONTACT_INQUIRIES',
          targetType: 'ContactInquiryBan',
          targetName: emailNormalized || ipClean || 'Pengirim',
          description: `Membuka blokir pengirim pesan masuk (${emailNormalized || ipClean})`,
          metadata: {
            target: targetRaw ?? 'BOTH',
            email: emailNormalized,
            ipAddress: ipClean,
            unbannedCount: updated.count
          } as unknown as Prisma.InputJsonValue,
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null
        }
      })

      return updated
    })

    return { unbannedCount: result.count }
  }

  static async resetInquiry(id: string, meta: RequestMeta = {}): Promise<ContactInquiryDTO> {
    return this.updateInquiry(
      id,
      {
        status: 'NEW',
        adminNotes: null
      },
      meta
    )
  }

  static async deleteInquiry(id: string, meta: RequestMeta = {}): Promise<{ deletedId: string }> {
    const actor = await resolveActorContext()

    if (!actor.canDelete) {
      throw new SystemIntegrationError(
        'Hanya Administrator yang memiliki izin untuk menghapus pesan masuk.',
        403
      )
    }

    const { inquiry } = getInquiryDelegate()

    if (!inquiry?.findUnique || !inquiry?.delete) {
      throw new SystemIntegrationError(
        'Model database ContactInquiry belum siap. Jalankan prisma generate dan db push terlebih dahulu.',
        500
      )
    }

    const cleanId = String(id ?? '').trim()

    if (!cleanId) {
      throw new SystemIntegrationError('ID pesan masuk tidak valid.', 400)
    }

    const existing = await inquiry.findUnique({
      where: { id: cleanId }
    })

    if (!existing) {
      throw new SystemIntegrationError('Data pesan masuk tidak ditemukan.', 404)
    }

    await prisma.$transaction(async tx => {
      const txClient = tx as unknown as {
        contactInquiry: {
          delete: (args: Record<string, unknown>) => Promise<ContactInquiryRow>
        }
      }

      await txClient.contactInquiry.delete({
        where: { id: cleanId }
      })

      await tx.activityLog.create({
        data: {
          userId: actor.userId,
          action: 'CONTACT_INQUIRY_DELETED',
          module: 'CMS_CONTACT_INQUIRIES',
          targetType: 'ContactInquiry',
          targetId: cleanId,
          targetName: existing.fullName,
          description: `Menghapus pesan masuk dari ${existing.fullName} (${existing.email})`,
          metadata: {
            email: existing.email,
            status: existing.status
          } as unknown as Prisma.InputJsonValue,
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null
        }
      })
    })

    await markInquiryNotificationsResolved(cleanId, 'ARCHIVED')

    return { deletedId: cleanId }
  }
}
