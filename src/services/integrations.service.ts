import crypto from 'node:crypto'

import { Prisma } from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import { INITIAL_BOT_INTEGRATIONS, INITIAL_CHANNELS } from '@/types/integrations'
import { discordWebhookSchema } from '@/validations/integrations.schema'
import type {
  BotIntegration,
  BotIntegrationId,
  NotificationChannel
} from '@/types/integrations'
import type {
  ConnectGoogleInput,
  CreateBotPairingInput,
  PatchIntegrationInput
} from '@/validations/integrations.schema'
import type { RequestMeta } from '@/services/auth.service'

export class IntegrationError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400
  ) {
    super(message)
  }
}

const isGmailAddress = (email?: string | null) => {
  if (!email) return false

  return /@gmail\.com$/i.test(email.trim())
}

export async function requireAuthenticatedUserId(): Promise<string> {
  const userId = await getAuthenticatedUserId()

  if (!userId) {
    throw new IntegrationError('Sesi tidak valid.', 401)
  }

  return userId
}

type IntegrationRecord = {
  userId: string
  gmailEnabled: boolean
  browserEnabled: boolean
  telegramConnected: boolean
  telegramEnabled: boolean
  telegramChatId: string | null
  telegramUsername: string | null
  telegramPairCode: string | null
  whatsappConnected: boolean
  whatsappEnabled: boolean
  whatsappPhone: string | null
  whatsappPairCode: string | null
  discordConnected: boolean
  discordEnabled: boolean
  discordWebhook: string | null
  discordChannel: string | null
}

function formatIntegrationPayload(
  user: {
    email: string
    googleId: string | null
  },
  record: IntegrationRecord
) {
  const botStateMap: Record<
    BotIntegrationId,
    {
      isConnected: boolean
      enabled: boolean
      accountLabel?: string
      webhookUrl?: string
    }
  > = {
    telegram: {
      isConnected: record.telegramConnected,
      enabled: record.telegramConnected ? record.telegramEnabled : false,
      accountLabel: record.telegramConnected
        ? record.telegramUsername
          ? `@${record.telegramUsername.replace(/^@/, '')}`
          : 'Bot Telegram Aktif'
        : undefined
    },
    whatsapp: {
      isConnected: record.whatsappConnected,
      enabled: record.whatsappConnected ? record.whatsappEnabled : false,
      accountLabel: record.whatsappConnected
        ? record.whatsappPhone || 'Bot WhatsApp Aktif'
        : undefined
    },
    discord: {
      isConnected: record.discordConnected,
      enabled: record.discordConnected ? record.discordEnabled : false,
      accountLabel: record.discordConnected
        ? record.discordChannel || 'Webhook Terhubung'
        : undefined,
      webhookUrl: record.discordWebhook ?? undefined
    }
  }

  const integrations: BotIntegration[] = INITIAL_BOT_INTEGRATIONS.map(item => {
    const state = botStateMap[item.id]

    return {
      ...item,
      isConnected: state.isConnected,
      enabled: state.enabled,
      accountLabel: state.accountLabel,
      webhookUrl: state.webhookUrl
    }
  })

  const channels: NotificationChannel[] = INITIAL_CHANNELS.map(channel => ({
    ...channel,
    enabled: channel.id === 'gmail' ? record.gmailEnabled : record.browserEnabled
  }))

  const userEmail = user.email ?? ''

  return {
    userEmail,
    integrations,
    channels,
    googleAccount: {
      email: userEmail,
      isGmail: isGmailAddress(userEmail),
      isConnected: Boolean(user.googleId)
    }
  }
}

export class IntegrationsService {
  private static async ensureIntegrationRecord(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        googleId: true,
        isActive: true
      }
    })

    if (!user) {
      throw new IntegrationError('Pengguna tidak ditemukan.', 404)
    }

    if (!user.isActive) {
      throw new IntegrationError('Akun tidak aktif.', 403)
    }

    const record = await prisma.userIntegration.upsert({
      where: { userId },
      create: { userId },
      update: {}
    })

    return { user, record }
  }

  static async getIntegrations(userId: string) {
    const { user, record } = await this.ensureIntegrationRecord(userId)

    return formatIntegrationPayload(user, record)
  }

  static async createBotPairing(
    userId: string,
    input: CreateBotPairingInput,
    meta: RequestMeta = {}
  ) {
    const { user } = await this.ensureIntegrationRecord(userId)

    const updatedRecord = await prisma.$transaction(async tx => {
      const saved = await tx.userIntegration.upsert({
        where: { userId },
        create: {
          userId,
          ...(input.provider === 'telegram'
            ? {
              telegramConnected: true,
              telegramEnabled: true,
              telegramPairCode: input.pairingCode
            }
            : {
              whatsappConnected: true,
              whatsappEnabled: true,
              whatsappPairCode: input.pairingCode
            })
        },
        update:
          input.provider === 'telegram'
            ? {
              telegramConnected: true,
              telegramEnabled: true,
              telegramPairCode: input.pairingCode
            }
            : {
              whatsappConnected: true,
              whatsappEnabled: true,
              whatsappPairCode: input.pairingCode
            }
      })

      await tx.activityLog.create({
        data: {
          userId,
          action: 'BOT_INTEGRATION_PAIRED',
          module: 'INTEGRATIONS',
          description: `Membuat koneksi bot ${input.provider.toUpperCase()}`,
          metadata: {
            provider: input.provider,
            pairingCode: input.pairingCode
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null
        }
      })

      return saved
    })

    return formatIntegrationPayload(user, updatedRecord)
  }

  static async updateIntegrationOrChannel(
    userId: string,
    input: PatchIntegrationInput,
    meta: RequestMeta = {}
  ) {
    const { user, record } = await this.ensureIntegrationRecord(userId)

    if (input.type === 'channel') {
      const updatedRecord = await prisma.$transaction(async tx => {
        const saved = await tx.userIntegration.upsert({
          where: { userId },
          create: {
            userId,
            gmailEnabled: input.id === 'gmail' ? input.enabled : true,
            browserEnabled: input.id === 'browser' ? input.enabled : false
          },
          update:
            input.id === 'gmail'
              ? { gmailEnabled: input.enabled }
              : { browserEnabled: input.enabled }
        })

        await tx.activityLog.create({
          data: {
            userId,
            action: 'NOTIFICATION_CHANNEL_UPDATED',
            module: 'INTEGRATIONS',
            description: `Mengubah channel notifikasi ${input.id} menjadi ${input.enabled ? 'aktif' : 'nonaktif'}`,
            metadata: {
              channel: input.id,
              enabled: input.enabled
            },
            ipAddress: meta.ipAddress ?? null,
            userAgent: meta.userAgent ?? null
          }
        })

        return saved
      })

      return formatIntegrationPayload(user, updatedRecord)
    }

    if (input.id === 'discord' && input.action === 'connect') {
      const parsedWebhook = discordWebhookSchema.safeParse(input.webhookUrl ?? '')

      if (!parsedWebhook.success) {
        throw new IntegrationError(
          parsedWebhook.error.issues[0]?.message || 'Format URL Webhook Discord tidak valid.',
          400
        )
      }

      const updatedRecord = await prisma.$transaction(async tx => {
        const saved = await tx.userIntegration.upsert({
          where: { userId },
          create: {
            userId,
            discordConnected: true,
            discordEnabled: true,
            discordWebhook: parsedWebhook.data,
            discordChannel: 'Webhook Terhubung'
          },
          update: {
            discordConnected: true,
            discordEnabled: true,
            discordWebhook: parsedWebhook.data,
            discordChannel: 'Webhook Terhubung'
          }
        })

        await tx.activityLog.create({
          data: {
            userId,
            action: 'DISCORD_WEBHOOK_CONNECTED',
            module: 'INTEGRATIONS',
            description: 'Menghubungkan Discord Webhook untuk notifikasi',
            metadata: {
              provider: 'discord'
            },
            ipAddress: meta.ipAddress ?? null,
            userAgent: meta.userAgent ?? null
          }
        })

        return saved
      })

      return formatIntegrationPayload(user, updatedRecord)
    }

    if (input.action === 'disconnect') {
      const updatedRecord = await prisma.$transaction(async tx => {
        const updateData: Prisma.UserIntegrationUpdateInput =
          input.id === 'telegram'
            ? {
              telegramConnected: false,
              telegramEnabled: false,
              telegramChatId: null,
              telegramUsername: null,
              telegramPairCode: null
            }
            : input.id === 'whatsapp'
              ? {
                whatsappConnected: false,
                whatsappEnabled: false,
                whatsappPhone: null,
                whatsappPairCode: null
              }
              : {
                discordConnected: false,
                discordEnabled: false,
                discordWebhook: null,
                discordChannel: null
              }

        const saved = await tx.userIntegration.upsert({
          where: { userId },
          create: { userId },
          update: updateData
        })

        await tx.activityLog.create({
          data: {
            userId,
            action: 'BOT_INTEGRATION_DISCONNECTED',
            module: 'INTEGRATIONS',
            description: `Memutuskan koneksi integrasi ${input.id}`,
            metadata: {
              provider: input.id
            },
            ipAddress: meta.ipAddress ?? null,
            userAgent: meta.userAgent ?? null
          }
        })

        return saved
      })

      return formatIntegrationPayload(user, updatedRecord)
    }

    // input.action === 'toggle'
    const isConnected =
      input.id === 'telegram'
        ? record.telegramConnected
        : input.id === 'whatsapp'
          ? record.whatsappConnected
          : record.discordConnected

    if (!isConnected) {
      throw new IntegrationError('Integrasi belum terhubung.', 400)
    }

    const nextEnabled = Boolean(input.enabled)

    const updatedRecord = await prisma.$transaction(async tx => {
      const updateData: Prisma.UserIntegrationUpdateInput =
        input.id === 'telegram'
          ? { telegramEnabled: nextEnabled }
          : input.id === 'whatsapp'
            ? { whatsappEnabled: nextEnabled }
            : { discordEnabled: nextEnabled }

      const saved = await tx.userIntegration.upsert({
        where: { userId },
        create: { userId },
        update: updateData
      })

      await tx.activityLog.create({
        data: {
          userId,
          action: 'BOT_INTEGRATION_TOGGLED',
          module: 'INTEGRATIONS',
          description: `Mengubah notifikasi ${input.id} menjadi ${nextEnabled ? 'aktif' : 'nonaktif'}`,
          metadata: {
            provider: input.id,
            enabled: nextEnabled
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null
        }
      })

      return saved
    })

    return formatIntegrationPayload(user, updatedRecord)
  }

  static async connectGoogle(
    userId: string,
    input: ConnectGoogleInput,
    meta: RequestMeta = {}
  ) {
    const { user, record } = await this.ensureIntegrationRecord(userId)

    if (!user.email.trim()) {
      throw new IntegrationError('Email belum terdaftar di database.', 400)
    }

    if (!isGmailAddress(user.email)) {
      throw new IntegrationError(
        `Wajib menggunakan Gmail yang terdaftar (${user.email}) untuk menghubungkan Google ID.`,
        400
      )
    }

    if (
      input?.expectedEmail &&
      input.expectedEmail.trim().toLowerCase() !== user.email.trim().toLowerCase()
    ) {
      throw new IntegrationError(
        `Email harus cocok dengan Gmail terdaftar di database (${user.email}).`,
        400
      )
    }

    const resolvedGoogleId =
      input?.googleId?.trim() ||
      user.googleId ||
      `google_${crypto.createHash('sha256').update(user.email.trim().toLowerCase()).digest('hex').slice(0, 24)}`

    try {
      const updatedUser = await prisma.$transaction(async tx => {
        const savedUser = await tx.user.update({
          where: { id: userId },
          data: { googleId: resolvedGoogleId },
          select: { email: true, googleId: true }
        })

        await tx.activityLog.create({
          data: {
            userId,
            action: 'GOOGLE_ID_CONNECTED',
            module: 'INTEGRATIONS',
            description: `Menghubungkan Google ID menggunakan Gmail ${user.email}`,
            metadata: {
              email: user.email
            },
            ipAddress: meta.ipAddress ?? null,
            userAgent: meta.userAgent ?? null
          }
        })

        return savedUser
      })

      return formatIntegrationPayload(updatedUser, record)
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new IntegrationError('Google ID ini sudah terhubung dengan akun lain.', 409)
      }

      throw error
    }
  }

  static async disconnectGoogle(userId: string, meta: RequestMeta = {}) {
    const { user, record } = await this.ensureIntegrationRecord(userId)

    const updatedUser = await prisma.$transaction(async tx => {
      const savedUser = await tx.user.update({
        where: { id: userId },
        data: { googleId: null },
        select: { email: true, googleId: true }
      })

      await tx.activityLog.create({
        data: {
          userId,
          action: 'GOOGLE_ID_DISCONNECTED',
          module: 'INTEGRATIONS',
          description: `Memutuskan koneksi Google ID (${user.email})`,
          metadata: {
            email: user.email
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null
        }
      })

      return savedUser
    })

    return formatIntegrationPayload(updatedUser, record)
  }
}
