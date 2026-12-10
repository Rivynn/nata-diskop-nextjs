import { prisma } from '@/libs/prisma'

export const PAIRING_CODE_REGEX = /\bDSKP-[A-Z0-9]{6}\b/i

export type PairTelegramResult =
  | { status: 'linked'; chatId: string; username: string | null }
  | { status: 'not_found'; code: string }

export async function pairTelegramByCode(params: {
  chatId: number | string
  username?: string | null
  code: string
}): Promise<PairTelegramResult> {
  const normalizedCode = params.code.trim().toUpperCase()
  const chatIdStr = String(params.chatId)
  const cleanUsername = params.username?.trim() || null

  const integration = await prisma.userIntegration.findFirst({
    where: {
      telegramPairCode: normalizedCode
    }
  })

  if (!integration) {
    return { status: 'not_found', code: normalizedCode }
  }

  await prisma.$transaction(async tx => {
    await tx.userIntegration.update({
      where: { id: integration.id },
      data: {
        telegramConnected: true,
        telegramEnabled: true,
        telegramChatId: chatIdStr,
        telegramUsername: cleanUsername,
        telegramPairCode: null
      }
    })

    await tx.activityLog.create({
      data: {
        userId: integration.userId,
        action: 'TELEGRAM_BOT_LINKED',
        module: 'INTEGRATIONS',
        description: `Akun terhubung ke bot Telegram (Chat ID: ${chatIdStr})`,
        metadata: {
          chatId: chatIdStr,
          username: cleanUsername
        }
      }
    })
  })

  return {
    status: 'linked',
    chatId: chatIdStr,
    username: cleanUsername
  }
}

export async function getTelegramUserStatusByChatId(chatId: number | string) {
  const chatIdStr = String(chatId)

  return prisma.userIntegration.findFirst({
    where: { telegramChatId: chatIdStr },
    select: {
      userId: true,
      telegramConnected: true,
      telegramEnabled: true,
      telegramUsername: true
    }
  })
}
