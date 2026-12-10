import crypto from 'crypto'
import type { z } from 'zod'
import bcrypt from 'bcryptjs'

import { prisma } from '@/libs/prisma'
import { getDashboardUrlByRole } from '@/libs/role-redirect'
import { ActivityLogService } from '@/services/activity-log.service'
import { NotificationService, type PanelKey } from '@/services/notification.service'
import type { GoogleProfile } from '@/libs/google-oauth'
import type { loginSchema } from '@/validations/auth.schema'

export interface RequestMeta {
  ipAddress?: string | null
  userAgent?: string | null
  location?: string | null
  secChUa?: string | null
  secChUaPlatform?: string | null
  secChUaMobile?: string | null
}

type ParsedUserAgent = {
  device: 'desktop' | 'mobile' | 'tablet'
  operatingSystem: string
  browser: string
}

function parseUserAgent(meta: RequestMeta): ParsedUserAgent {
  const agent = (meta.userAgent || '').trim()
  const lower = agent.toLowerCase()
  const chUa = (meta.secChUa || '').toLowerCase()
  const chPlatform = (meta.secChUaPlatform || '').replace(/"/g, '').toLowerCase()
  const isChMobile = (meta.secChUaMobile || '').includes('?1')

  // 1. Deteksi tipe perangkat
  let device: ParsedUserAgent['device'] = 'desktop'

  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/.test(lower)) {
    device = 'tablet'
  } else if (
    isChMobile ||
    /mobile|iphone|ipod|android.*mobile|blackberry|iemobile|opera mini/.test(lower)
  ) {
    device = 'mobile'
  }

  // 2. Deteksi Sistem Operasi
  let operatingSystem = ''

  if (/windows nt 10/.test(lower)) {
    operatingSystem = 'Windows 10 / 11'
  } else if (/windows nt 6\.3/.test(lower)) {
    operatingSystem = 'Windows 8.1'
  } else if (/windows nt 6\.1/.test(lower)) {
    operatingSystem = 'Windows 7'
  } else if (/windows/.test(lower) || chPlatform.includes('windows')) {
    operatingSystem = 'Windows'
  } else if (
    /mac os x|macintosh/.test(lower) ||
    chPlatform.includes('macos') ||
    chPlatform.includes('mac')
  ) {
    operatingSystem = 'macOS'
  } else if (/android/.test(lower) || chPlatform.includes('android')) {
    operatingSystem = 'Android'
  } else if (/iphone|ipad|ipod/.test(lower) || chPlatform.includes('ios')) {
    operatingSystem = 'iOS'
  } else if (/cros/.test(lower) || chPlatform.includes('chrome os')) {
    operatingSystem = 'ChromeOS'
  } else if (/linux/.test(lower) || chPlatform.includes('linux')) {
    operatingSystem = 'Linux'
  }

  if (!operatingSystem) {
    operatingSystem = device === 'mobile' ? 'Perangkat Mobile' : 'Desktop Web'
  }

  // 3. Deteksi Browser
  let browser = ''

  if (/edg\//.test(lower) || chUa.includes('microsoft edge') || chUa.includes('edg')) {
    browser = 'Microsoft Edge'
  } else if (/opr\/|opera/.test(lower) || chUa.includes('opera')) {
    browser = 'Opera'
  } else if (chUa.includes('brave')) {
    browser = 'Brave'
  } else if (/firefox\//.test(lower)) {
    browser = 'Mozilla Firefox'
  } else if (
    /chrome\/|chromium\//.test(lower) ||
    chUa.includes('google chrome') ||
    chUa.includes('chromium')
  ) {
    browser = 'Google Chrome'
  } else if (/safari\//.test(lower) && !/chrome\//.test(lower)) {
    browser = 'Safari'
  } else if (/mozilla/.test(lower)) {
    browser = 'Web Browser'
  }

  if (!browser) {
    browser = 'Browser Web'
  }

  return { device, operatingSystem, browser }
}

function buildDeviceSignature(parsed: ParsedUserAgent): string {
  return `${parsed.device}|${parsed.operatingSystem}|${parsed.browser}`.toLowerCase()
}

function resolveSecurityHrefByRoles(roleNames: string[]): {
  defaultHref: string
  hrefByPanel: Partial<Record<PanelKey, string>>
} {
  const hrefByPanel: Partial<Record<PanelKey, string>> = {
    admin: '/admin/account-settings?tab=security',
    employee: '/employee/account-settings?tab=security',
    participants: '/participants/account-settings?tab=security'
  }

  const upper = roleNames.map(r => r.toUpperCase())
  if (upper.includes('ADMIN') || upper.includes('SUPER_ADMIN')) {
    return { defaultHref: hrefByPanel.admin!, hrefByPanel }
  }
  if (upper.includes('PEGAWAI') || upper.includes('EMPLOYEE') || upper.includes('STAFF')) {
    return { defaultHref: hrefByPanel.employee!, hrefByPanel }
  }

  return { defaultHref: hrefByPanel.participants!, hrefByPanel }
}

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 401,
    public readonly field?: 'identifier' | 'password'
  ) {
    super(message)
  }
}

export class AuthService {
  static async login(data: z.infer<typeof loginSchema>, meta: RequestMeta = {}) {
    const identifier = data.identifier.trim()

    // 1. Cari user berdasarkan Email, Username, atau NIP
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: identifier.toLowerCase() },
          { username: identifier },
          { nip: identifier }
        ]
      },
      include: {
        roles: { include: { role: true } },
        profile: true
      }
    })

    // 2. Cek keberadaan akun
    if (!user) {
      await this.recordAuthAudit({
        identifierAttempted: identifier,
        provider: 'CREDENTIALS',
        status: 'FAILED',
        reason: 'USER_NOT_FOUND',
        action: 'AUTH_LOGIN_FAILED',
        description: `Percobaan login gagal untuk identifier "${identifier}" (akun tidak ditemukan)`,
        meta
      })

      throw new AuthError('Kredensial tidak valid.', 401, 'identifier')
    }

    // 3. Cek status aktif akun
    if (!user.isActive) {
      await this.recordAuthAudit({
        userId: user.id,
        identifierAttempted: identifier,
        provider: 'CREDENTIALS',
        status: 'BLOCKED',
        reason: 'ACCOUNT_INACTIVE',
        action: 'AUTH_LOGIN_BLOCKED',
        description: `Login ditolak untuk ${user.email} (akun nonaktif)`,
        meta
      })

      throw new AuthError('Akun dinonaktifkan. Hubungi administrator.', 403, 'identifier')
    }

    // 4. Cek jika akun dibuat via Google dan belum punya password lokal
    if (!user.passwordHash) {
      await this.recordAuthAudit({
        userId: user.id,
        identifierAttempted: identifier,
        provider: 'CREDENTIALS',
        status: 'FAILED',
        reason: 'NO_LOCAL_PASSWORD',
        action: 'AUTH_LOGIN_FAILED',
        description: `Percobaan login lokal gagal untuk ${user.email} (akun khusus Google)`,
        meta
      })

      throw new AuthError(
        'Akun ini terdaftar melalui Google. Silakan masuk dengan Google.',
        401,
        'identifier'
      )
    }

    // 5. Verifikasi password
    const isValid = await bcrypt.compare(data.password, user.passwordHash)

    if (!isValid) {
      await this.recordAuthAudit({
        userId: user.id,
        identifierAttempted: identifier,
        provider: 'CREDENTIALS',
        status: 'FAILED',
        reason: 'INVALID_PASSWORD',
        action: 'AUTH_LOGIN_FAILED',
        description: `Percobaan login gagal untuk ${user.email} (password salah)`,
        meta
      })

      throw new AuthError('Kredensial tidak valid.', 401, 'identifier')
    }

    // 6. Cek role aktif & tentukan tujuan redirect
    const activeRoles = user.roles.map(r => r.role).filter(r => r.isActive)

    if (activeRoles.length === 0) {
      await this.recordAuthAudit({
        userId: user.id,
        identifierAttempted: identifier,
        provider: 'CREDENTIALS',
        status: 'BLOCKED',
        reason: 'NO_ACTIVE_ROLE',
        action: 'AUTH_LOGIN_BLOCKED',
        description: `Login ditolak untuk ${user.email} (tidak memiliki peran aktif)`,
        meta
      })

      throw new AuthError('Akun tidak memiliki peran aktif. Hubungi administrator.', 403, 'identifier')
    }

    const roleNames = activeRoles.map(r => r.name)
    const rawHomePath = activeRoles[0]?.homePath
    const redirectTo =
      (roleNames.includes('STAFF') || roleNames.includes('PEGAWAI')) &&
      !roleNames.includes('ADMIN') &&
      (!rawHomePath || rawHomePath === '/admin')
        ? '/staff'
        : rawHomePath || getDashboardUrlByRole(roleNames)
    const now = new Date()

    const [, session] = await Promise.all([
      prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: now }
      }),
      this.createUserSession(user.id, meta, now, {
        provider: 'CREDENTIALS',
        roleNames
      })
    ])

    await this.recordAuthAudit({
      userId: user.id,
      identifierAttempted: identifier,
      provider: 'CREDENTIALS',
      status: 'SUCCESS',
      action: 'AUTH_LOGIN_SUCCESS',
      description: `${user.fullName} berhasil login ke ${redirectTo}`,
      metadata: { roles: roleNames, redirectTo, sessionId: session.id },
      meta
    })

    return {
      id: user.id,
      sessionId: session.id,
      sessionToken: session.sessionToken,
      fullName: user.fullName,
      email: user.email,
      avatarUrl: user.profile?.avatarUrl ?? null,
      roles: roleNames,
      redirectTo
    }
  }

  static async loginWithGoogle(googleUser: GoogleProfile, meta: RequestMeta = {}) {
    const email = googleUser.email.toLowerCase()

    if (googleUser.email_verified === false) {
      await this.recordAuthAudit({
        identifierAttempted: email,
        provider: 'GOOGLE',
        status: 'BLOCKED',
        reason: 'GOOGLE_EMAIL_UNVERIFIED',
        action: 'AUTH_GOOGLE_LOGIN_BLOCKED',
        description: `Login Google ditolak untuk ${email} (email belum terverifikasi)`,
        meta
      })

      throw new AuthError('Email Google belum terverifikasi.', 403)
    }

    // Cari berdasarkan googleId atau email yang sudah terdaftar di DISKOP
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ googleId: googleUser.sub }, { email }]
      },
      include: {
        roles: { include: { role: true } },
        profile: true
      }
    })

    if (!user) {
      await this.recordAuthAudit({
        identifierAttempted: email,
        provider: 'GOOGLE',
        status: 'FAILED',
        reason: 'GOOGLE_ACCOUNT_NOT_REGISTERED',
        action: 'AUTH_GOOGLE_LOGIN_FAILED',
        description: `Login Google gagal untuk ${email} (akun belum terdaftar di DISKOP)`,
        meta
      })

      throw new AuthError('Email Google belum terdaftar di sistem DISKOP.', 403)
    }

    if (!user.isActive) {
      await this.recordAuthAudit({
        userId: user.id,
        identifierAttempted: email,
        provider: 'GOOGLE',
        status: 'BLOCKED',
        reason: 'ACCOUNT_INACTIVE',
        action: 'AUTH_GOOGLE_LOGIN_BLOCKED',
        description: `Login Google ditolak untuk ${user.email} (akun nonaktif)`,
        meta
      })

      throw new AuthError('Akun dinonaktifkan. Hubungi administrator.', 403)
    }

    const activeRoles = user.roles.map(r => r.role).filter(r => r.isActive)

    if (activeRoles.length === 0) {
      await this.recordAuthAudit({
        userId: user.id,
        identifierAttempted: email,
        provider: 'GOOGLE',
        status: 'BLOCKED',
        reason: 'NO_ACTIVE_ROLE',
        action: 'AUTH_GOOGLE_LOGIN_BLOCKED',
        description: `Login Google ditolak untuk ${user.email} (tidak memiliki peran aktif)`,
        meta
      })

      throw new AuthError('Akun tidak memiliki peran aktif. Hubungi administrator.', 403)
    }

    const roleNames = activeRoles.map(r => r.name)
    const rawHomePath = activeRoles[0]?.homePath
    const redirectTo =
      (roleNames.includes('STAFF') || roleNames.includes('PEGAWAI')) &&
      !roleNames.includes('ADMIN') &&
      (!rawHomePath || rawHomePath === '/admin')
        ? '/staff'
        : rawHomePath || getDashboardUrlByRole(roleNames)
    const now = new Date()

    // Tautkan googleId & avatarUrl Google jika belum ada, perbarui lastLoginAt, dan catat sesi aktif
    const [updatedUser, session] = await Promise.all([
      prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: user.googleId ?? googleUser.sub,
          lastLoginAt: now,
          ...(googleUser.picture && !user.profile?.avatarUrl
            ? {
              profile: {
                upsert: {
                  create: { avatarUrl: googleUser.picture },
                  update: { avatarUrl: googleUser.picture }
                }
              }
            }
            : {})
        },
        include: { profile: true }
      }),
      this.createUserSession(user.id, meta, now, {
        provider: 'GOOGLE',
        roleNames
      })
    ])

    await this.recordAuthAudit({
      userId: user.id,
      identifierAttempted: email,
      provider: 'GOOGLE',
      status: 'SUCCESS',
      action: 'AUTH_GOOGLE_LOGIN_SUCCESS',
      description: `${user.fullName} berhasil login via Google ke ${redirectTo}`,
      metadata: { roles: roleNames, redirectTo, sessionId: session.id },
      meta
    })

    return {
      id: updatedUser.id,
      sessionId: session.id,
      sessionToken: session.sessionToken,
      fullName: updatedUser.fullName,
      email: updatedUser.email,
      avatarUrl: updatedUser.profile?.avatarUrl ?? null,
      roles: roleNames,
      redirectTo
    }
  }

  private static async isNewDeviceLogin(
    userId: string,
    parsed: ParsedUserAgent
  ): Promise<boolean> {
    const previousSessions = await prisma.userSession.findMany({
      where: { userId },
      select: {
        device: true,
        operatingSystem: true,
        browser: true
      },
      take: 30,
      orderBy: { loggedInAt: 'desc' }
    })

    // Belum pernah punya sesi login sebelumnya -> anggap baseline awal, jangan beri peringatan perangkat baru
    if (previousSessions.length === 0) {
      return false
    }

    const currentSignature = buildDeviceSignature(parsed)

    const knownSignatures = new Set(
      previousSessions.map(s =>
        buildDeviceSignature({
          device:
            s.device === 'mobile' || s.device === 'tablet' || s.device === 'desktop'
              ? s.device
              : 'desktop',
          operatingSystem: s.operatingSystem || '',
          browser: s.browser || ''
        })
      )
    )

    return !knownSignatures.has(currentSignature)
  }

  private static async createUserSession(
    userId: string,
    meta: RequestMeta,
    now: Date = new Date(),
    context?: { provider?: 'CREDENTIALS' | 'GOOGLE'; roleNames?: string[] }
  ) {
    const parsed = parseUserAgent(meta)
    const isNewDevice = await this.isNewDeviceLogin(userId, parsed)
    const sessionToken = crypto.randomBytes(32).toString('hex')

    const createdSession = await prisma.userSession.create({
      data: {
        userId,
        sessionToken,
        device: parsed.device,
        operatingSystem: parsed.operatingSystem,
        browser: parsed.browser,
        ipAddress: meta.ipAddress ?? null,
        location: meta.location ?? 'Banjarbaru, Kalimantan Selatan',
        userAgent: meta.userAgent ? meta.userAgent.slice(0, 255) : null,
        status: 'ACTIVE',
        lastActivityAt: now,
        loggedInAt: now
      },
      select: {
        id: true,
        sessionToken: true
      }
    })

    if (isNewDevice) {
      const { defaultHref, hrefByPanel } = resolveSecurityHrefByRoles(context?.roleNames ?? [])
      const locationLabel = meta.location || meta.ipAddress || 'Lokasi tidak diketahui'

      void NotificationService.create({
        scope: 'USER',
        userId,
        category: 'SECURITY_NEW_DEVICE',
        title: `Login dari Perangkat Baru — ${parsed.operatingSystem}`,
        subtitle: `${parsed.browser} (${parsed.device}) • ${locationLabel}. Jika bukan Anda, segera periksa sesi aktif.`,
        href: defaultHref,
        hrefByPanel,
        avatarIcon: 'tabler-device-laptop',
        avatarColor: 'warning',
        metadata: {
          sessionId: createdSession.id,
          device: parsed.device,
          operatingSystem: parsed.operatingSystem,
          browser: parsed.browser,
          ipAddress: meta.ipAddress ?? null,
          provider: context?.provider ?? 'CREDENTIALS'
        }
      }).catch(err => console.error('[AUTH_NEW_DEVICE_NOTIF_ERROR]:', err))
    }

    return createdSession
  }

  private static async recordAuthAudit(params: {
    userId?: string
    identifierAttempted: string
    provider: 'CREDENTIALS' | 'GOOGLE'
    status: 'SUCCESS' | 'FAILED' | 'BLOCKED'
    reason?: string
    action: string
    description: string
    metadata?: Record<string, unknown>
    meta: RequestMeta
  }) {
    await Promise.all([
      prisma.loginHistory.create({
        data: {
          userId: params.userId ?? null,
          identifierAttempted: params.identifierAttempted,
          provider: params.provider,
          status: params.status,
          failureReason: params.reason ?? null,
          ipAddress: params.meta.ipAddress ?? null,
          userAgent: params.meta.userAgent ? params.meta.userAgent.slice(0, 255) : null
        }
      }),
      ActivityLogService.record({
        userId: params.userId ?? null,
        action: params.action,
        module: 'AUTH',
        description: params.description,
        metadata: {
          provider: params.provider,
          status: params.status,
          ...(params.reason ? { reason: params.reason } : {}),
          ...(params.metadata ?? {})
        },
        ipAddress: params.meta.ipAddress ?? null,
        userAgent: params.meta.userAgent ? params.meta.userAgent.slice(0, 255) : null
      })
    ])
  }
}
