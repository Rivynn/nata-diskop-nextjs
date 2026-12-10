import type { AuditAction, Prisma } from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'

import type {
  ActivityAction,
  ActivityStatus,
  ActivityType
} from '@/views/admin/access/activity/types'

const DEFAULT_LOCATION = 'Banjarbaru, Kalimantan Selatan'

export type ActivityRequestContext = {
  ipAddress?: string | null
  userAgent?: string | null
  location?: string | null
  secChUa?: string | null
  secChUaPlatform?: string | null
}

export type RecordActivityParams = {
  userId?: string | number | null
  actorName?: string | null
  activity?: string | null
  action: string
  auditAction?: AuditAction | null
  module: string
  description: string
  reason?: string | null
  status?: ActivityStatus | 'blocked' | string | null
  ipAddress?: string | null
  location?: string | null
  device?: string | null
  browser?: string | null
  userAgent?: string | null
  secChUa?: string | null
  secChUaPlatform?: string | null
  target?: {
    type: string
    id: string
    name: string
  } | null
  targetType?: string | null
  targetId?: string | null
  targetName?: string | null
  oldValues?: Record<string, unknown> | null
  newValues?: Record<string, unknown> | null
  metadata?: Record<string, unknown> | null
}

export type AdminActivityItem = ActivityType & {
  isToday: boolean
}

const VALID_ACTIONS = new Set<ActivityAction>([
  'login',
  'logout',
  'login_failed',
  'create',
  'update',
  'delete',
  'approve',
  'reject',
  'verify',
  'change_role',
  'change_password',
  'publish',
  'unpublish'
])

function toNumericId(rawId: unknown, fallbackIndex = 0): number {
  if (typeof rawId === 'number' && Number.isFinite(rawId)) {
    return Math.trunc(rawId)
  }

  const str = String(rawId ?? '').trim()

  if (/^\d+$/.test(str)) {
    const parsed = Number(str)

    if (Number.isSafeInteger(parsed)) return parsed
  }

  // Hash deterministik ke angka positif jika id berupa UUID/string non-numerik
  let hash = 0

  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0
  }

  const positive = Math.abs(hash)

  return positive > 0 ? positive : fallbackIndex + 1
}

function cleanUserId(rawUserId?: string | number | null): string | null {
  if (rawUserId === undefined || rawUserId === null) return null
  const cleaned = String(rawUserId).trim()

  if (!cleaned || cleaned === 'undefined' || cleaned === 'null') return null

  return cleaned
}

export function resolveActorUserId(...candidates: unknown[]): string | null {
  for (const candidate of candidates) {
    if (!candidate) continue

    if (typeof candidate === 'string' || typeof candidate === 'number') {
      const cleaned = cleanUserId(candidate)

      if (cleaned) return cleaned
      continue
    }

    if (typeof candidate === 'object') {
      const obj = candidate as Record<string, unknown>

      const userObj =
        obj.user && typeof obj.user === 'object' ? (obj.user as Record<string, unknown>) : null

      const dataObj =
        obj.data && typeof obj.data === 'object' ? (obj.data as Record<string, unknown>) : null

      const dataUserObj =
        dataObj?.user && typeof dataObj.user === 'object'
          ? (dataObj.user as Record<string, unknown>)
          : null

      const found = cleanUserId(
        (obj.id as string | number | null | undefined) ??
        (obj.userId as string | number | null | undefined) ??
        (obj.sub as string | number | null | undefined) ??
        (userObj?.id as string | number | null | undefined) ??
        (dataUserObj?.id as string | number | null | undefined) ??
        (dataObj?.id as string | number | null | undefined)
      )

      if (found) return found
    }
  }

  return null
}

function normalizeStatus(
  rawStatus?: string | null,
  rawAction?: string,
  metadata?: unknown
): ActivityStatus {
  const s = (rawStatus || '').trim().toLowerCase()

  if (s === 'failed' || s === 'error' || s === 'blocked') return 'failed'
  if (s === 'success') return 'success'

  const upperAction = (rawAction || '').toUpperCase()

  const metaObj =
    metadata && typeof metadata === 'object' && !Array.isArray(metadata)
      ? (metadata as Record<string, unknown>)
      : null

  const metaStatus = String(metaObj?.status ?? '').toLowerCase()

  if (
    metaStatus === 'failed' ||
    metaStatus === 'error' ||
    metaStatus === 'blocked' ||
    upperAction.includes('FAILED') ||
    upperAction.includes('BLOCKED') ||
    upperAction.includes('ERROR')
  ) {
    return 'failed'
  }

  return 'success'
}

function normalizeAction(rawAction: string, status: ActivityStatus): ActivityAction {
  const lower = rawAction.trim().toLowerCase()
  const upper = rawAction.trim().toUpperCase()

  if (VALID_ACTIONS.has(lower as ActivityAction)) {
    return lower as ActivityAction
  }

  if (upper.includes('LOGOUT')) return 'logout'

  if (
    upper.includes('LOGIN_FAILED') ||
    upper.includes('LOGIN_BLOCKED') ||
    (upper.includes('LOGIN') && status === 'failed')
  ) {
    return 'login_failed'
  }

  if (upper.includes('LOGIN')) return 'login'
  if (upper.includes('PASSWORD')) return 'change_password'
  if (upper.includes('ROLE')) return 'change_role'
  if (upper.includes('UNPUBLISH')) return 'unpublish'
  if (upper.includes('PUBLISH')) return 'publish'
  if (upper.includes('APPROVE')) return 'approve'
  if (upper.includes('REJECT')) return 'reject'
  if (upper.includes('VERIFY')) return 'verify'
  if (upper.includes('DELETE') || upper.includes('REVOKE')) return 'delete'
  if (upper.includes('CREATE') || upper.includes('REGISTER')) return 'create'

  return 'update'
}

export function parseDeviceAndBrowser(params: {
  userAgent?: string | null
  secChUa?: string | null
  secChUaPlatform?: string | null
  savedDevice?: string | null
  savedBrowser?: string | null
}) {
  const ua = (params.userAgent || '').toLowerCase()
  const chUa = (params.secChUa || '').toLowerCase()
  const chPlatform = (params.secChUaPlatform || '').replace(/"/g, '').toLowerCase()

  let device = params.savedDevice?.trim() || ''

  if (!device) {
    if (/windows nt 10/.test(ua)) device = 'Windows 10 / 11'
    else if (/windows nt 6\.3/.test(ua)) device = 'Windows 8.1'
    else if (/windows/.test(ua) || chPlatform.includes('windows')) device = 'Windows'
    else if (/mac os x|macintosh/.test(ua) || chPlatform.includes('mac')) device = 'macOS'
    else if (/android/.test(ua) || chPlatform.includes('android')) device = 'Android'
    else if (/iphone|ipad|ipod/.test(ua) || chPlatform.includes('ios')) device = 'iOS'
    else if (/linux/.test(ua) || chPlatform.includes('linux')) device = 'Linux'
    else device = 'Desktop Web'
  }

  let browser = params.savedBrowser?.trim() || ''

  if (!browser) {
    if (/edg\//.test(ua) || chUa.includes('microsoft edge') || chUa.includes('edg')) {
      browser = 'Microsoft Edge'
    } else if (/opr\/|opera/.test(ua) || chUa.includes('opera')) {
      browser = 'Opera'
    } else if (chUa.includes('brave')) {
      browser = 'Brave'
    } else if (/firefox\//.test(ua)) {
      browser = 'Mozilla Firefox'
    } else if (
      /chrome\/|chromium\//.test(ua) ||
      chUa.includes('google chrome') ||
      chUa.includes('chromium')
    ) {
      browser = 'Google Chrome'
    } else if (/safari\//.test(ua) && !/chrome\//.test(ua)) {
      browser = 'Safari'
    } else {
      browser = 'Browser Web'
    }
  }

  return { device, browser }
}

function buildDefaultActivityTitle(action: ActivityAction, description: string): string {
  const titles: Record<ActivityAction, string> = {
    login: 'Login ke Sistem',
    logout: 'Logout dari Sistem',
    login_failed: 'Percobaan Login Gagal',
    create: 'Menambah Data Baru',
    update: 'Memperbarui Data',
    delete: 'Menghapus Data',
    approve: 'Menyetujui Pengajuan',
    reject: 'Menolak Pengajuan',
    verify: 'Memverifikasi Data',
    change_role: 'Mengubah Role Pengguna',
    change_password: 'Mengubah Kata Sandi',
    publish: 'Mempublikasikan Konten',
    unpublish: 'Membatalkan Publikasi'
  }

  return titles[action] || description.slice(0, 80)
}

function formatAvatarUrl(
  rawAvatar: string | null | undefined,
  updatedAt?: Date | null,
  fallbackStamp?: number
): string {
  const trimmed = rawAvatar?.trim()

  if (!trimmed) return ''

  const stamp = updatedAt?.getTime() || fallbackStamp || Date.now()

  if (trimmed.startsWith('data:') || trimmed.startsWith('http')) {
    return trimmed
  }

  return `${trimmed}${trimmed.includes('?') ? '&' : '?'}v=${stamp}`
}

function formatIndoDateTime(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function extractRequestContext(headers?: Headers | null): ActivityRequestContext {
  if (!headers) {
    return {
      ipAddress: null,
      userAgent: null,
      location: DEFAULT_LOCATION,
      secChUa: null,
      secChUaPlatform: null
    }
  }

  const forwardedFor = headers.get('x-forwarded-for')
  const realIp = headers.get('x-real-ip')

  const ipAddress =
    (forwardedFor ? forwardedFor.split(',')[0]?.trim() : '') ||
    (realIp ? realIp.trim() : '') ||
    null

  const userAgent = headers.get('user-agent')?.trim() || null
  const secChUa = headers.get('sec-ch-ua')?.trim() || null
  const secChUaPlatform = headers.get('sec-ch-ua-platform')?.trim() || null

  return {
    ipAddress,
    userAgent,
    location: DEFAULT_LOCATION,
    secChUa,
    secChUaPlatform
  }
}

export class ActivityLogService {
  /**
   * Mencatat log aktivitas lengkap ke tabel `activity_logs`.
   */
  static async record(
    params: RecordActivityParams,
    options?: {
      tx?: Prisma.TransactionClient
      swallowError?: boolean
    }
  ) {
    const swallowError = options?.swallowError ?? !options?.tx
    const client = options?.tx ?? prisma

    try {
      const normalizedUserId = cleanUserId(params.userId)
      const normalizedStatus = normalizeStatus(params.status, params.action, params.metadata)
      const normalizedAction = normalizeAction(params.action, normalizedStatus)

      const { device, browser } = parseDeviceAndBrowser({
        userAgent: params.userAgent,
        secChUa: params.secChUa,
        secChUaPlatform: params.secChUaPlatform,
        savedDevice: params.device,
        savedBrowser: params.browser
      })

      const activityTitle =
        params.activity?.trim() || buildDefaultActivityTitle(normalizedAction, params.description)

      const targetType = params.target?.type ?? params.targetType ?? null
      const targetId = params.target?.id ?? params.targetId ?? null
      const targetName = params.target?.name ?? params.targetName ?? null

      const data: Prisma.ActivityLogCreateInput = {
        ...(params.actorName?.trim()
          ? { actorName: params.actorName.trim().slice(0, 150) }
          : {}),
        activity: activityTitle.slice(0, 160),
        action: normalizedAction,
        ...(params.auditAction ? { auditAction: params.auditAction } : {}),
        module: params.module.trim().toUpperCase(),
        description: params.description.trim(),
        ...(params.reason?.trim() ? { reason: params.reason.trim() } : {}),
        status: normalizedStatus,
        ipAddress: params.ipAddress ?? null,
        location: params.location?.trim() || DEFAULT_LOCATION,
        device: device.slice(0, 80),
        browser: browser.slice(0, 80),
        userAgent: params.userAgent ? params.userAgent.slice(0, 255) : null,
        targetType: targetType ? targetType.slice(0, 60) : null,
        targetId: targetId ? String(targetId).slice(0, 100) : null,
        targetName: targetName ? targetName.slice(0, 160) : null,
        ...(params.oldValues !== undefined && params.oldValues !== null
          ? { oldValues: params.oldValues as Prisma.InputJsonValue }
          : {}),
        ...(params.newValues !== undefined && params.newValues !== null
          ? { newValues: params.newValues as Prisma.InputJsonValue }
          : {}),
        ...(params.metadata !== undefined && params.metadata !== null
          ? { metadata: params.metadata as Prisma.InputJsonValue }
          : {}),
        ...(normalizedUserId
          ? {
            user: {
              connect: { id: normalizedUserId }
            }
          }
          : {})
      }

      return await client.activityLog.create({ data })
    } catch (error) {
      console.error('ActivityLogService.record failed:', error)

      if (!swallowError) {
        throw error
      }

      return null
    }
  }

  /**
   * Mengambil daftar log aktivitas milik user tertentu (untuk profil user).
   */
  static async getUserActivityLogs(
    userId: string,
    options?: {
      module?: string | null
      limit?: number
    }
  ) {
    const normalizedUserId = cleanUserId(userId)

    if (!normalizedUserId) return null

    const moduleFilter = (options?.module || 'ALL').trim().toUpperCase()
    const rawLimit = options?.limit ?? 40
    const take = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 100) : 40

    const [user, logs] = await Promise.all([
      prisma.user.findUnique({
        where: { id: normalizedUserId },
        select: {
          id: true,
          fullName: true,
          profile: {
            select: {
              avatarUrl: true,
              updatedAt: true
            }
          }
        }
      }),
      prisma.activityLog.findMany({
        where: {
          userId: normalizedUserId,
          ...(moduleFilter && moduleFilter !== 'ALL' ? { module: moduleFilter } : {})
        },
        orderBy: { createdAt: 'desc' },
        take
      })
    ])

    if (!user) {
      return null
    }

    const rawAvatar = user.profile?.avatarUrl?.trim() || null

    const stamp = (user.profile?.updatedAt ?? new Date()).getTime()

    const userAvatarUrl = rawAvatar
      ? rawAvatar.startsWith('data:') || rawAvatar.startsWith('http')
        ? rawAvatar
        : `${rawAvatar}${rawAvatar.includes('?') ? '&' : '?'}v=${stamp}`
      : ''

    return {
      userFullName: user.fullName,
      userAvatarUrl,
      items: logs.map((log, idx) => ({
        id: toNumericId(log.id, idx),
        activity: log.activity,
        action: log.action,
        module: log.module,
        description: log.description,
        status: log.status,
        metadata: log.metadata,
        ipAddress: log.ipAddress,
        userAgent: log.userAgent,
        createdAt: log.createdAt.toISOString()
      }))
    }
  }

  /**
   * Mengambil seluruh log aktivitas semua pengguna untuk Admin (/admin/access/activity).
   */
  static async getAllActivityLogs(limit = 200): Promise<{
    id: number;
    user: {
      id: any;
      name: any;
      username: any;
      avatar: string;
      role: "admin" | "pegawai" | "pelatih" | "peserta" | "mitra"
    };
    activity: string;
    action: "login" | "logout" | "login_failed" | "create" | "update" | "delete" | "approve" | "reject" | "verify" | "change_role" | "change_password" | "publish" | "unpublish";
    module: string;
    description: string;
    status: "success" | "failed";
    ipAddress: string;
    location: string;
    device: string;
    browser: string;
    createdAt: string;
    isToday: boolean;
    target: { id: string; type: string; name: string } | undefined;
    metadata: { before: string | undefined; after: string | undefined } | undefined
  }[]> {
    const take = Number.isFinite(limit) ? Math.min(Math.max(Math.trunc(limit), 1), 500) : 200

    const logs = await prisma.activityLog.findMany({
      orderBy: { createdAt: 'desc' },
      take,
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
                  select: { name: true }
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

    const today = new Date()

    return logs.map((log, idx) => {
      const createdDate = new Date(log.createdAt)
      const status = normalizeStatus(log.status, log.action, log.metadata)
      const action = normalizeAction(log.action, status)

      const { device, browser } = parseDeviceAndBrowser({
        userAgent: log.userAgent,
        savedDevice: log.device,
        savedBrowser: log.browser
      })

      const metaObj =
        log.metadata && typeof log.metadata === 'object' && !Array.isArray(log.metadata)
          ? (log.metadata as Record<string, unknown>)
          : null

      const fallbackName =
        log.actorName?.trim() ||
        (typeof metaObj?.actorName === 'string' && metaObj.actorName.trim()
          ? metaObj.actorName.trim()
          : typeof metaObj?.userName === 'string' && metaObj.userName.trim()
            ? metaObj.userName.trim()
            : null)

      const fallbackUsername =
        typeof metaObj?.actorUsername === 'string' && metaObj.actorUsername.trim()
          ? metaObj.actorUsername.trim()
          : typeof metaObj?.actorEmail === 'string' && metaObj.actorEmail.includes('@')
            ? metaObj.actorEmail.split('@')[0].trim()
            : null

      const rawRole = (
        log.user?.roles[0]?.role.name ||
        (typeof metaObj?.actorRole === 'string' ? metaObj.actorRole : '') ||
        'peserta'
      ).toLowerCase()

      const role = (
        ['admin', 'pegawai', 'pelatih', 'peserta', 'mitra'].includes(rawRole)
          ? rawRole
          : rawRole.includes('admin')
            ? 'admin'
            : rawRole.includes('pegawai') || rawRole.includes('staff')
              ? 'pegawai'
              : rawRole.includes('pelatih') || rawRole.includes('trainer')
                ? 'pelatih'
                : rawRole.includes('mitra') || rawRole.includes('vendor')
                  ? 'mitra'
                  : 'peserta'
      ) as ActivityType['user']['role']

      const beforeVal = metaObj?.before != null ? String(metaObj.before) : undefined
      const afterVal = metaObj?.after != null ? String(metaObj.after) : undefined

      const target =
        log.targetId || log.targetName
          ? {
            id: log.targetId || String(log.id),
            type: log.targetType || log.module.toLowerCase(),
            name: log.targetName || log.module
          }
          : undefined

      const resolvedName =
        log.user?.fullName?.trim() ||
        fallbackName ||
        (log.userId ? `Pengguna (${String(log.userId).slice(0, 8)})` : 'Sistem / Tamu')

      const resolvedUsername =
        log.user?.username?.trim() ||
        log.user?.email?.split('@')[0]?.trim() ||
        fallbackUsername ||
        (log.userId ? String(log.userId).slice(0, 8) : 'sistem')

      return {
        id: toNumericId(log.id, idx),
        user: {
          id: log.user?.id || log.userId || 'system',
          name: resolvedName,
          username: resolvedUsername,
          avatar: formatAvatarUrl(
            log.user?.profile?.avatarUrl,
            log.user?.profile?.updatedAt,
            createdDate.getTime()
          ),
          role
        },
        activity: log.activity?.trim() || buildDefaultActivityTitle(action, log.description),
        action,
        module: log.module,
        description: log.description,
        status,
        ipAddress: log.ipAddress || '127.0.0.1',
        location: log.location?.trim() || DEFAULT_LOCATION,
        device,
        browser,
        createdAt: formatIndoDateTime(createdDate),
        isToday: isSameCalendarDay(createdDate, today),
        target,
        metadata:
          beforeVal !== undefined || afterVal !== undefined
            ? { before: beforeVal, after: afterVal }
            : undefined
      }
    })
  }
}
