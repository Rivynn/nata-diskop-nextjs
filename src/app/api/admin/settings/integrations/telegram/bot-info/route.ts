import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import { requireAdminUserId, SystemIntegrationError } from '@/services/system-integrations.service'
import {
  DEFAULT_TELEGRAM_LINKED_TEXT,
  DEFAULT_TELEGRAM_WELCOME,
  getGrammyGlobalConfig,
  syncTelegramBotProfileWithGrammy
} from '@/libs/telegram/bot'

export async function GET(req: NextRequest) {
  try {
    await requireAdminUserId()

    const queryToken = req.nextUrl.searchParams.get('token')?.trim()
    const sysRow = await prisma.systemIntegration.findUnique({
      where: { key: 'TELEGRAM' },
      select: { config: true }
    })

    const rawCfg =
      sysRow?.config && typeof sysRow.config === 'object' && !Array.isArray(sysRow.config)
        ? (sysRow.config as Record<string, unknown>)
        : {}

    const dbToken = typeof rawCfg.botToken === 'string' ? rawCfg.botToken.trim() : ''
    const tokenToUse =
      queryToken && !queryToken.startsWith('••••') ? queryToken : dbToken

    if (!tokenToUse) {
      return NextResponse.json(
        { success: false, message: 'Bot Token Telegram belum tersimpan di sistem.' },
        { status: 400 }
      )
    }

    const botProfile = await syncTelegramBotProfileWithGrammy(tokenToUse)
    const globalCfg = await getGrammyGlobalConfig()

    return NextResponse.json({
      success: true,
      data: {
        bot: {
          id: botProfile.id,
          firstName: botProfile.firstName,
          username: botProfile.username
        },
        config: {
          botUsername: botProfile.username || globalCfg.botUsername,
          displayName: globalCfg.displayName || botProfile.firstName,
          welcomeMessage: globalCfg.welcomeMessage || DEFAULT_TELEGRAM_WELCOME,
          linkedSuccessText: globalCfg.linkedSuccessText || DEFAULT_TELEGRAM_LINKED_TEXT,
          disableNotification: globalCfg.disableNotification,
          disableWebPreview: globalCfg.disableWebPreview
        }
      }
    })
  } catch (error) {
    if (error instanceof SystemIntegrationError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }

    console.error('GET /api/admin/settings/integrations/telegram/bot-info error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal mengambil profil bot dari Telegram.' },
      { status: 500 }
    )
  }
}
