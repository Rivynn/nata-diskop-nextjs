import bcrypt from 'bcryptjs'

import { PasswordChangeSource } from '@/generated/prisma/enums'
import { prisma } from '@/libs/prisma'
import { ActivityLogService } from '@/services/activity-log.service'
import { NotificationService, type PanelKey } from '@/services/notification.service'
import type { RequestMeta } from '@/services/auth.service'
import type { ChangePasswordInput } from '@/validations/password.schema'

export class PasswordError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400
  ) {
    super(message)
    this.name = 'PasswordError'
  }
}

type ParsedClientMeta = {
  device: string
  browser: string
  location: string | null
  ipAddress: string | null
  userAgent: string | null
}

function parseClientMeta(meta: RequestMeta): ParsedClientMeta {
  const ua = (meta.userAgent || '').trim()
  const lower = ua.toLowerCase()

  let device = 'Desktop'
  if (/ipad|tablet|android(?!.*mobile)/.test(lower)) {
    device = 'Tablet'
  } else if (/mobile|iphone|ipod|android/.test(lower)) {
    device = 'Mobile'
  }

  let browser = 'Browser Web'
  if (/edg\//.test(lower)) browser = 'Microsoft Edge'
  else if (/opr\/|opera/.test(lower)) browser = 'Opera'
  else if (/firefox\//.test(lower)) browser = 'Mozilla Firefox'
  else if (/chrome\/|chromium\//.test(lower)) browser = 'Google Chrome'
  else if (/safari\//.test(lower) && !/chrome\//.test(lower)) browser = 'Safari'

  return {
    device,
    browser,
    location: meta.location?.trim() || 'Banjarbaru, Kalimantan Selatan',
    ipAddress: meta.ipAddress?.trim() || null,
    userAgent: ua ? ua.slice(0, 255) : null
  }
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

export class PasswordService {
  static async changePassword(userId: string, input: ChangePasswordInput, meta: RequestMeta = {}) {
    const cleanUserId = userId?.trim()
    if (!cleanUserId) {
      throw new PasswordError('Sesi pengguna tidak valid.', 401)
    }

    const newPassword = input.newPassword
    const currentPassword = input.currentPassword?.trim() || ''

    // 1. Validasi data user & status aktif langsung dari DB
    const user = await prisma.user.findFirst({
      where: {
        id: cleanUserId,
        deletedAt: null
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        passwordHash: true,
        passwordChangedAt: true,
        isActive: true,
        status: true,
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

    if (!user) {
      throw new PasswordError('Pengguna tidak ditemukan.', 404)
    }

    if (!user.isActive || user.status !== 'ACTIVE') {
      throw new PasswordError('Akun tidak aktif atau sedang dibatasi. Hubungi administrator.', 403)
    }

    // 2. Cek kebijakan panjang minimum kata sandi dari SystemGeneralSetting bila config tersedia di DB
    const generalSetting = await prisma.systemGeneralSetting
      .findUnique({
        where: { key: 'DEFAULT' },
        select: { config: true } as never
      })
      .catch(() => null)

    const minLengthFromDb =
      generalSetting &&
      typeof generalSetting === 'object' &&
      'config' in generalSetting &&
      generalSetting.config &&
      typeof generalSetting.config === 'object' &&
      'minPasswordLength' in generalSetting.config &&
      typeof (generalSetting.config as { minPasswordLength?: unknown }).minPasswordLength === 'number'
        ? (generalSetting.config as { minPasswordLength: number }).minPasswordLength
        : 8

    if (newPassword.length < minLengthFromDb) {
      throw new PasswordError(`Kata sandi baru minimal ${minLengthFromDb} karakter.`, 400)
    }

    const hasExistingPassword = Boolean(user.passwordHash)
    let source: PasswordChangeSource = PasswordChangeSource.SELF_UPDATE

    if (hasExistingPassword) {
      if (!currentPassword) {
        throw new PasswordError('Kata sandi saat ini wajib diisi.', 400)
      }

      const isCurrentValid = await bcrypt.compare(currentPassword, user.passwordHash!)
      if (!isCurrentValid) {
        throw new PasswordError('Kata sandi saat ini tidak sesuai.', 400)
      }

      const isSameAsCurrent = await bcrypt.compare(newPassword, user.passwordHash!)

      if (isSameAsCurrent) {
        throw new PasswordError('Kata sandi baru tidak boleh sama dengan kata sandi saat ini.', 400)
      }

      source = PasswordChangeSource.SELF_UPDATE
    } else {
      // Akun tanpa passwordHash (mis. login Google) menyetel kata sandi awal
      source = PasswordChangeSource.INITIAL_SET
    }

    // 3. Cek riwayat perubahan kata sandi terakhir di DB (hindari perubahan beruntun dalam waktu terlalu singkat)
    const lastHistory = await prisma.passwordHistory.findFirst({
      where: { userId: user.id },
      orderBy: { changedAt: 'desc' },
      select: {
        id: true,
        changedAt: true,
        source: true
      }
    })

    const now = new Date()
    const minCooldownMs = 30 * 1000 // cegah double-submit / spam ubah sandi dalam 30 detik

    if (lastHistory && now.getTime() - new Date(lastHistory.changedAt).getTime() < minCooldownMs) {
      throw new PasswordError(
        'Kata sandi baru saja diperbarui. Tunggu beberapa saat sebelum mengubahnya lagi.',
        429
      )
    }

    const nextPasswordHash = await bcrypt.hash(newPassword, 10)
    const clientMeta = parseClientMeta(meta)

    const noteText =
      source === PasswordChangeSource.INITIAL_SET
        ? 'Menyetel kata sandi awal secara mandiri oleh pengguna'
        : 'Mengubah kata sandi secara mandiri oleh pengguna'

    // 4. Simpan perubahan ke User, PasswordHistory, dan ActivityLog secara atomik
    const historyRecord = await prisma.$transaction(async tx => {
      // Pastikan ulang status user di dalam transaksi
      const lockedUser = await tx.user.findFirst({
        where: {
          id: user.id,
          deletedAt: null,
          isActive: true
        },
        select: { id: true, fullName: true }
      })

      if (!lockedUser) {
        throw new PasswordError('Status akun berubah saat proses berlangsung.', 409)
      }

      await tx.user.update({
        where: { id: user.id },
        data: {
          passwordHash: nextPasswordHash,
          passwordChangedAt: now,
          updatedById: user.id
        }
      })

      const createdHistory = await tx.passwordHistory.create({
        data: {
          userId: user.id,
          changedById: user.id,
          changedByName: user.fullName,
          source,
          note: noteText,
          ipAddress: clientMeta.ipAddress,
          location: clientMeta.location,
          device: clientMeta.device,
          browser: clientMeta.browser,
          userAgent: clientMeta.userAgent,
          changedAt: now
        },
        select: {
          id: true,
          source: true,
          note: true,
          device: true,
          browser: true,
          location: true,
          changedAt: true
        }
      })

      await ActivityLogService.record(
        {
          userId: user.id,
          actorName: user.fullName,
          activity: source === PasswordChangeSource.INITIAL_SET ? 'Set Kata Sandi Awal' : 'Ubah Kata Sandi',
          action: source === PasswordChangeSource.INITIAL_SET ? 'PASSWORD_INITIAL_SET' : 'PASSWORD_CHANGED',
          module: 'SECURITY',
          description: `${user.fullName} memperbarui kata sandi akun (${source})`,
          targetType: 'User',
          targetId: user.id,
          targetName: user.fullName,
          metadata: {
            passwordHistoryId: createdHistory.id,
            source,
            changedAt: now.toISOString()
          },
          ipAddress: clientMeta.ipAddress,
          location: clientMeta.location,
          device: clientMeta.device,
          browser: clientMeta.browser,
          userAgent: clientMeta.userAgent
        },
        { tx, swallowError: false }
      )

      return createdHistory
    })

    // 5. Kirim notifikasi keamanan khusus ke pengguna terkait (non-blocking)
    const roleNames = user.roles
      .filter(ur => ur.role?.isActive)
      .map(ur => String(ur.role.name).toUpperCase())

    const { defaultHref, hrefByPanel } = resolveSecurityHrefByRoles(roleNames)
    const locationLabel = clientMeta.location || clientMeta.ipAddress || 'Lokasi tidak diketahui'

    const notifTitle =
      source === PasswordChangeSource.INITIAL_SET
        ? 'Kata Sandi Awal Berhasil Diatur'
        : 'Kata Sandi Akun Telah Diubah'

    const notifSubtitle = `${clientMeta.browser} (${clientMeta.device}) • ${locationLabel}. Jika Anda tidak melakukan perubahan ini, segera amankan akun Anda.`

    void NotificationService.create({
      scope: 'USER',
      userId: user.id,
      category: 'SECURITY_PASSWORD_CHANGED',
      title: notifTitle,
      subtitle: notifSubtitle,
      href: defaultHref,
      hrefByPanel,
      avatarIcon: 'tabler-shield-lock',
      avatarColor: 'warning',
      metadata: {
        passwordHistoryId: historyRecord.id,
        source,
        device: clientMeta.device,
        browser: clientMeta.browser,
        ipAddress: clientMeta.ipAddress,
        location: clientMeta.location,
        changedAt: now.toISOString()
      }
    }).catch(err => console.error('[PASSWORD_CHANGE_NOTIF_ERROR]:', err))

    return {
      updated: true,
      source: historyRecord.source,
      changedAt: historyRecord.changedAt,
      historyId: historyRecord.id
    }
  }
}
