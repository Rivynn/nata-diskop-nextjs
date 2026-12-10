import { prisma } from '@/libs/prisma'
import { getTelegramBotConfig } from './config'
import { createTelegramBot } from './bot'

export async function sendTelegramDirectMessage(
  chatId: string | number,
  text: string,
  customToken?: string
): Promise<boolean> {
  const bot = await createTelegramBot(customToken)

  await bot.api.sendMessage(String(chatId), text)

  return true
}

export async function sendTelegramNotificationToUser(
  userId: string,
  text: string
): Promise<boolean> {
  const sysConfig = await getTelegramBotConfig()

  if (!sysConfig.isConnected || !sysConfig.isEnabled || !sysConfig.token) {
    return false
  }

  const userIntegration = await prisma.userIntegration.findUnique({
    where: { userId },
    select: {
      telegramConnected: true,
      telegramEnabled: true,
      telegramChatId: true
    }
  })

  if (
    !userIntegration?.telegramConnected ||
    !userIntegration.telegramEnabled ||
    !userIntegration.telegramChatId
  ) {
    return false
  }

  return sendTelegramDirectMessage(userIntegration.telegramChatId, text, sysConfig.token)
}
