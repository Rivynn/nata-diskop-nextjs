import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { webhookCallback } from 'grammy'

import { createTelegramBot, getTelegramBotConfig } from '@/libs/telegram'

export async function POST(req: NextRequest) {
  try {
    const { webhookSecret } = await getTelegramBotConfig()

    if (webhookSecret) {
      const incomingSecret = req.headers.get('x-telegram-bot-api-secret-token')

      if (incomingSecret !== webhookSecret) {
        return NextResponse.json({ ok: false }, { status: 401 })
      }
    }

    const bot = await createTelegramBot()
    const handleUpdate = webhookCallback(bot, 'std/http')

    return await handleUpdate(req)
  } catch (error) {
    console.error('POST /api/integrations/telegram/webhook error:', error)

    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
