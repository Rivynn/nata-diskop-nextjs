// src/libs/telegram/webhook.ts
import { getTelegramBotConfig } from './config'

type TelegramWebhookInfo = {
  url: string
  has_custom_certificate: boolean
  pending_update_count: number
  last_error_date?: number
  last_error_message?: string
}

type TelegramApiResponse<T> = {
  ok: boolean
  result?: T
  description?: string
}

export async function setTelegramWebhook(webhookUrl: string, customToken?: string) {
  const { token, webhookSecret } = await getTelegramBotConfig()
  const activeToken = customToken?.trim() || token

  if (!activeToken) {
    throw new Error('Bot Token Telegram belum diatur.')
  }

  const res = await fetch(`https://api.telegram.org/bot${activeToken}/setWebhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      url: webhookUrl,
      ...(webhookSecret ? { secret_token: webhookSecret } : {})
    })
  })

  const json = (await res.json().catch(() => null)) as TelegramApiResponse<boolean> | null

  if (!res.ok || !json?.ok) {
    throw new Error(json?.description || 'Gagal mendaftarkan webhook ke Telegram.')
  }

  return true
}

export async function getTelegramWebhookInfo(customToken?: string): Promise<TelegramWebhookInfo> {
  const { token } = await getTelegramBotConfig()
  const activeToken = customToken?.trim() || token

  if (!activeToken) {
    throw new Error('Bot Token Telegram belum diatur.')
  }

  const res = await fetch(`https://api.telegram.org/bot${activeToken}/getWebhookInfo`, {
    method: 'GET',
    cache: 'no-store'
  })

  const json = (await res.json().catch(() => null)) as TelegramApiResponse<TelegramWebhookInfo> | null

  if (!res.ok || !json?.ok || !json.result) {
    throw new Error(json?.description || 'Gagal mengambil info webhook Telegram.')
  }

  return json.result
}
