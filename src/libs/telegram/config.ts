import { prisma } from '@/libs/prisma'

export type TelegramBotConfig = {
  token: string | null
  webhookSecret: string | null
  isConnected: boolean
  isEnabled: boolean
  botUsername: string
  welcomeMessage: string
}

export type TelegramBotProfile = {
  id: number
  isBot: boolean
  firstName: string
  username?: string
}

type TelegramApiResponse<T> = {
  ok: boolean
  result?: T
  description?: string
}

export const DEFAULT_TELEGRAM_WELCOME =
  'Halo! Kirimkan kode registrasi (contoh: DSKP-XXXXXX) dari halaman akun Anda untuk menghubungkan notifikasi Telegram.'

export async function getTelegramBotConfig(): Promise<TelegramBotConfig> {
  const record = await prisma.systemIntegration.findUnique({
    where: { key: 'TELEGRAM' },
    select: {
      isConnected: true,
      isEnabled: true,
      config: true
    }
  })

  const cfg =
    record?.config && typeof record.config === 'object' && !Array.isArray(record.config)
      ? (record.config as Record<string, unknown>)
      : {}

  const dbToken =
    typeof cfg.botToken === 'string' && cfg.botToken.trim() && !cfg.botToken.startsWith('••••')
      ? cfg.botToken.trim()
      : null

  const token = dbToken || process.env.TELEGRAM_BOT_TOKEN?.trim() || null
  const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim() || null

  const rawUsername = typeof cfg.botUsername === 'string' ? cfg.botUsername.trim() : ''
  const botUsername = rawUsername ? `@${rawUsername.replace(/^@/, '')}` : ''

  const welcomeMessage =
    typeof cfg.welcomeMessage === 'string' && cfg.welcomeMessage.trim()
      ? cfg.welcomeMessage.trim()
      : DEFAULT_TELEGRAM_WELCOME

  return {
    token,
    webhookSecret,
    isConnected: Boolean(record?.isConnected),
    isEnabled: Boolean(record?.isEnabled),
    botUsername,
    welcomeMessage
  }
}

export async function fetchTelegramBotProfile(customToken?: string): Promise<TelegramBotProfile> {
  const { token } = await getTelegramBotConfig()
  const activeToken = customToken?.trim() || token

  if (!activeToken) {
    throw new Error('Bot Token Telegram belum dikonfigurasi.')
  }

  const res = await fetch(`https://api.telegram.org/bot${activeToken}/getMe`, {
    method: 'GET',
    cache: 'no-store'
  })

  const json = (await res.json().catch(() => null)) as TelegramApiResponse<TelegramBotProfile> | null

  if (!res.ok || !json?.ok || !json.result) {
    throw new Error(json?.description || 'Gagal mengambil profil bot dari Telegram.')
  }

  return json.result
}
