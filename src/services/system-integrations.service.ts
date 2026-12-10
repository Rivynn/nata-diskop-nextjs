import { Bot } from 'grammy'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  browserConfigSchema,
  discordConfigSchema,
  emailConfigSchema,
  telegramConfigSchema,
  webhookConfigSchema,
  whatsappConfigSchema
} from '@/validations/system-integrations.schema'
import type {
  SaveSystemIntegrationInput,
  SystemIntegrationKeyType,
  ToggleSystemIntegrationInput
} from '@/validations/system-integrations.schema'
import type { RequestMeta } from '@/services/auth.service'

export class SystemIntegrationError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400
  ) {
    super(message)
  }
}

const SECRET_PLACEHOLDER = '••••••••••••'

const SENSITIVE_FIELDS: Record<SystemIntegrationKeyType, string[]> = {
  TELEGRAM: ['botToken'],
  EMAIL: ['password'],
  WHATSAPP: ['apiKey'],
  DISCORD: [],
  BROWSER: [],
  WEBHOOK: ['secretToken']
}

const DEFAULT_INTEGRATION_META: Array<{
  key: SystemIntegrationKeyType
  category: 'messaging' | 'notification'
  title: string
  logo: string
  defaultSubtitle: string
}> = [
  {
    key: 'WHATSAPP',
    category: 'messaging',
    title: 'WhatsApp',
    logo: '/images/logos/whatsapp.png',
    defaultSubtitle: 'WhatsApp Business'
  },
  {
    key: 'TELEGRAM',
    category: 'messaging',
    title: 'Telegram',
    logo: '/images/logos/telegram.png',
    defaultSubtitle: 'Bot Notifikasi'
  },
  {
    key: 'DISCORD',
    category: 'messaging',
    title: 'Discord',
    logo: '/images/logos/discord.png',
    defaultSubtitle: 'Bot Notifikasi'
  },
  {
    key: 'EMAIL',
    category: 'notification',
    title: 'Email',
    logo: '/images/logos/gmail.png',
    defaultSubtitle: 'Layanan Email SMTP'
  },
  {
    key: 'BROWSER',
    category: 'notification',
    title: 'Browser',
    logo: '/images/logos/browser.png',
    defaultSubtitle: 'Notifikasi Internal Web'
  },
  {
    key: 'WEBHOOK',
    category: 'notification',
    title: 'Webhook',
    logo: '/images/logos/webhook.png',
    defaultSubtitle: 'Layanan Notifikasi Eksternal'
  }
]

async function verifyTelegramTokenWithGrammy(token: string) {
  const trimmed = token.trim()

  if (!trimmed || trimmed.length < 10) {
    throw new SystemIntegrationError('Token bot wajib diisi.', 400)
  }

  try {
    const bot = new Bot(trimmed)
    const me = await bot.api.getMe()

    return {
      botId: me.id,
      firstName: me.first_name,
      username: me.username ? `@${me.username}` : ''
    }
  } catch {
    throw new SystemIntegrationError(
      'Token bot tidak valid atau gagal diverifikasi ke Telegram. Data tidak disimpan ke database.',
      400
    )
  }
}

function normalizeEmailConfig(rawConfig: Record<string, unknown>) {
  const parsed = emailConfigSchema.safeParse(rawConfig)

  if (!parsed.success) {
    throw new SystemIntegrationError(
      parsed.error.issues[0]?.message || 'Konfigurasi Email SMTP tidak valid.',
      400
    )
  }

  const data = parsed.data
  const explicitFromEmail = data.fromEmail?.trim() || ''
  const usernameLooksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.username.trim())

  const resolvedFromEmail =
    explicitFromEmail ||
    (usernameLooksLikeEmail ? data.username.trim() : '') ||
    process.env.SMTP_FROM_EMAIL?.trim() ||
    ''

  return {
    ...data,
    fromEmail: resolvedFromEmail
  }
}

function validateConfigByKey(key: SystemIntegrationKeyType, rawConfig: Record<string, unknown>) {
  if (key === 'EMAIL') {
    return normalizeEmailConfig(rawConfig)
  }

  const schemaMap = {
    TELEGRAM: telegramConfigSchema,
    WHATSAPP: whatsappConfigSchema,
    DISCORD: discordConfigSchema,
    BROWSER: browserConfigSchema,
    WEBHOOK: webhookConfigSchema
  } as const

  const parsed = schemaMap[key].safeParse(rawConfig)

  if (!parsed.success) {
    throw new SystemIntegrationError(
      parsed.error.issues[0]?.message || `Konfigurasi ${key} tidak valid.`,
      400
    )
  }

  return parsed.data as Record<string, unknown>
}

function maskSensitiveConfig(key: SystemIntegrationKeyType, rawConfig: unknown) {
  if (!rawConfig || typeof rawConfig !== 'object' || Array.isArray(rawConfig)) {
    return {}
  }

  const copy = { ...(rawConfig as Record<string, unknown>) }

  for (const field of SENSITIVE_FIELDS[key]) {
    if (typeof copy[field] === 'string' && copy[field]) {
      copy[field] = SECRET_PLACEHOLDER
    }
  }

  return copy
}

function buildSubtitle(
  key: SystemIntegrationKeyType,
  fallback: string,
  config: Record<string, unknown>
) {
  if (key === 'TELEGRAM') {
    const uname = typeof config.botUsername === 'string' && config.botUsername ? config.botUsername : ''

    const displayName =
      typeof config.displayName === 'string' && config.displayName.trim()
        ? config.displayName.trim()
        : typeof config.botFirstName === 'string' && config.botFirstName.trim()
          ? config.botFirstName.trim()
          : ''

    if (displayName && uname) return `${displayName} (${uname})`
    if (displayName) return displayName
    if (uname) return uname
  }

  if (key === 'EMAIL') {
    const fromEmail = typeof config.fromEmail === 'string' && config.fromEmail.trim()
      ? config.fromEmail.trim()
      : ''

    const host = typeof config.host === 'string' && config.host.trim()
      ? config.host.trim()
      : ''

    if (fromEmail) return fromEmail
    if (host) return host
  }

  if (key === 'WHATSAPP' && typeof config.senderNumber === 'string' && config.senderNumber) {
    return config.senderNumber
  }

  if (key === 'WEBHOOK' && typeof config.endpointUrl === 'string' && config.endpointUrl) {
    return config.endpointUrl
  }

  return fallback
}

export async function requireAdminUserId(): Promise<string> {
  const userId = await getAuthenticatedUserId()

  if (!userId) {
    throw new SystemIntegrationError('Sesi tidak valid.', 401)
  }

  const adminUser = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      isActive: true,
      roles: {
        include: {
          role: { select: { name: true, panel: true } }
        }
      }
    }
  })

  if (!adminUser || !adminUser.isActive) {
    throw new SystemIntegrationError('Akun tidak memiliki akses.', 403)
  }

  const isAdmin = adminUser.roles.some(
    r => r.role.panel === 'ADMIN' || r.role.name === 'ADMIN'
  )

  if (!isAdmin) {
    throw new SystemIntegrationError('Hanya administrator yang dapat mengubah pengaturan ini.', 403)
  }

  return userId
}

export class SystemIntegrationService {
  static async listAll() {
    const records = await prisma.systemIntegration.findMany({
      include: {
        updatedBy: {
          select: { id: true, fullName: true }
        }
      }
    })

    const recordMap = new Map(records.map(r => [r.key, r]))

    return DEFAULT_INTEGRATION_META.map(meta => {
      const existing = recordMap.get(meta.key)

      const rawCfg =
        existing?.config && typeof existing.config === 'object' && !Array.isArray(existing.config)
          ? (existing.config as Record<string, unknown>)
          : {}

      const maskedConfig = maskSensitiveConfig(meta.key, existing?.config)

      return {
        key: meta.key,
        category: meta.category,
        title: existing?.title || meta.title,
        logo: meta.logo,
        subtitle: existing?.isConnected
          ? buildSubtitle(meta.key, existing.subtitle || meta.defaultSubtitle, rawCfg)
          : 'Belum terhubung',
        isConnected: Boolean(existing?.isConnected),
        isEnabled: Boolean(existing?.isEnabled && existing?.isConnected),
        config: maskedConfig,
        updatedAt: existing?.updatedAt ? existing.updatedAt.toISOString() : null,
        updatedBy: existing?.updatedBy?.fullName ?? null
      }
    })
  }

  static async saveConfig(
    adminId: string,
    input: SaveSystemIntegrationInput,
    meta: RequestMeta = {}
  ) {
    const metaDef = DEFAULT_INTEGRATION_META.find(m => m.key === input.key)

    if (!metaDef) {
      throw new SystemIntegrationError('Jenis integrasi tidak dikenal.', 400)
    }

    const existing = await prisma.systemIntegration.findUnique({
      where: { key: input.key }
    })

    const existingConfig =
      existing?.config && typeof existing.config === 'object' && !Array.isArray(existing.config)
        ? (existing.config as Record<string, unknown>)
        : {}

    const mergedRawConfig: Record<string, unknown> = {
      ...existingConfig,
      ...input.config
    }

    for (const secretField of SENSITIVE_FIELDS[input.key]) {
      if (mergedRawConfig[secretField] === SECRET_PLACEHOLDER && existingConfig[secretField]) {
        mergedRawConfig[secretField] = existingConfig[secretField]
      }
    }

    if (input.key === 'TELEGRAM') {
      const rawToken = typeof mergedRawConfig.botToken === 'string' ? mergedRawConfig.botToken : ''
      const botInfo = await verifyTelegramTokenWithGrammy(rawToken)

      mergedRawConfig.botToken = rawToken.trim()
      mergedRawConfig.botId = botInfo.botId
      mergedRawConfig.botFirstName = botInfo.firstName

      if (botInfo.username) {
        mergedRawConfig.botUsername = botInfo.username
      }

      if (typeof mergedRawConfig.displayName !== 'string' || !mergedRawConfig.displayName.trim()) {
        mergedRawConfig.displayName = botInfo.firstName
      }
    }

    const validatedConfig =
      input.key === 'TELEGRAM'
        ? {
          ...existingConfig,
          ...validateConfigByKey('TELEGRAM', {
            botToken: mergedRawConfig.botToken,
            botUsername: mergedRawConfig.botUsername ?? '',
            displayName: mergedRawConfig.displayName ?? mergedRawConfig.botFirstName,
            avatarUrl: mergedRawConfig.avatarUrl ?? '',
            welcomeMessage:
              mergedRawConfig.welcomeMessage ??
              'Halo! Kirimkan kode tautan dari halaman akun Anda untuk menghubungkan notifikasi Telegram.',
            linkedSuccessText:
              mergedRawConfig.linkedSuccessText ??
              'Akun Anda sudah berhasil terhubung dengan notifikasi Telegram.',
            disableNotification: Boolean(mergedRawConfig.disableNotification),
            disableWebPreview:
              mergedRawConfig.disableWebPreview !== undefined
                ? Boolean(mergedRawConfig.disableWebPreview)
                : true
          }),
          botId: mergedRawConfig.botId,
          botFirstName: mergedRawConfig.botFirstName
        }
        : validateConfigByKey(input.key, mergedRawConfig)

    const computedSubtitle = buildSubtitle(input.key, metaDef.defaultSubtitle, validatedConfig)

    await prisma.$transaction(async tx => {
      await tx.systemIntegration.upsert({
        where: { key: input.key },
        create: {
          key: input.key,
          title: metaDef.title,
          subtitle: computedSubtitle,
          isConnected: true,
          isEnabled: input.isEnabled,
          config: validatedConfig,
          updatedById: adminId
        },
        update: {
          subtitle: computedSubtitle,
          isConnected: true,
          isEnabled: input.isEnabled,
          config: validatedConfig,
          updatedById: adminId
        }
      })

      await tx.activityLog.create({
        data: {
          userId: adminId,
          action: 'SYSTEM_INTEGRATION_CONFIGURED',
          module: 'SYSTEM_SETTINGS',
          description: `Memperbarui konfigurasi sistem ${metaDef.title}`,
          metadata: {
            key: input.key,
            isEnabled: input.isEnabled
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null
        }
      })
    })

    return this.listAll()
  }

  static async toggleStatus(
    adminId: string,
    input: ToggleSystemIntegrationInput,
    meta: RequestMeta = {}
  ) {
    const existing = await prisma.systemIntegration.findUnique({
      where: { key: input.key }
    })

    if (!existing || !existing.isConnected) {
      throw new SystemIntegrationError(
        'Konfigurasi layanan belum diatur. Lengkapi pengaturan sebelum mengaktifkan layanan.',
        400
      )
    }

    await prisma.$transaction(async tx => {
      await tx.systemIntegration.update({
        where: { key: input.key },
        data: {
          isEnabled: input.isEnabled,
          updatedById: adminId
        }
      })

      await tx.activityLog.create({
        data: {
          userId: adminId,
          action: 'SYSTEM_INTEGRATION_TOGGLED',
          module: 'SYSTEM_SETTINGS',
          description: `${input.isEnabled ? 'Mengaktifkan' : 'Menonaktifkan'} layanan sistem ${existing.title}`,
          metadata: {
            key: input.key,
            isEnabled: input.isEnabled
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null
        }
      })
    })

    return this.listAll()
  }
}
