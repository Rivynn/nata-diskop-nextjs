import { Bot } from 'grammy'

import { prisma } from '@/libs/prisma'
import { getTelegramBotConfig } from './config'
import { getTelegramUserStatusByChatId, PAIRING_CODE_REGEX, pairTelegramByCode } from './pairing'

export const DEFAULT_TELEGRAM_WELCOME =
  'Halo! Kirimkan kode registrasi (contoh: DSKP-XXXXXX) dari halaman akun Anda untuk menghubungkan notifikasi Telegram.'

export const DEFAULT_TELEGRAM_LINKED_TEXT =
  'Berhasil! Akun Anda kini terhubung dengan bot notifikasi Telegram.'

type TelegramBotConfigRow = {
  displayName?: string | null
  botUsername?: string | null
  botId?: string | null
  welcomeMessage?: string | null
  linkedSuccessText?: string | null
  disableNotification?: boolean | null
  disableWebPreview?: boolean | null
}

export type SyncedTelegramBotProfile = {
  id: number
  firstName: string
  username: string
  avatarUrl: string | null
  syncedAt: string
}

async function findTelegramBotConfigRecord(
  systemIntegrationId: string
): Promise<TelegramBotConfigRow | null> {
  const client = prisma as unknown as {
    telegramBotConfig?: {
      findUnique?: (args: {
        where: { systemIntegrationId: string }
      }) => Promise<TelegramBotConfigRow | null>
    }
  }

  if (!client.telegramBotConfig?.findUnique) {
    return null
  }

  return client.telegramBotConfig.findUnique({
    where: { systemIntegrationId }
  })
}

async function upsertTelegramBotConfigRecord(params: {
  systemIntegrationId: string
  botId: string
  botUsername: string
  displayName: string
  syncedAt: Date
}): Promise<void> {
  const client = prisma as unknown as {
    telegramBotConfig?: {
      upsert?: (args: {
        where: { systemIntegrationId: string }
        create: Record<string, unknown>
        update: Record<string, unknown>
      }) => Promise<unknown>
    }
  }

  if (!client.telegramBotConfig?.upsert) {
    return
  }

  await client.telegramBotConfig.upsert({
    where: { systemIntegrationId: params.systemIntegrationId },
    create: {
      systemIntegrationId: params.systemIntegrationId,
      botId: params.botId,
      botUsername: params.botUsername || null,
      displayName: params.displayName,
      welcomeMessage: DEFAULT_TELEGRAM_WELCOME,
      linkedSuccessText: DEFAULT_TELEGRAM_LINKED_TEXT,
      lastSyncedAt: params.syncedAt
    },
    update: {
      botId: params.botId,
      botUsername: params.botUsername || null,
      displayName: params.displayName,
      lastSyncedAt: params.syncedAt
    }
  })
}

async function resolveTelegramBotPhotoUrl(bot: Bot, token: string, userId: number): Promise<string | null> {
  try {
    const photos = await bot.api.getUserProfilePhotos(userId, { limit: 1 })
    const firstPhotoSizes = photos.photos?.[0]

    if (!firstPhotoSizes || firstPhotoSizes.length === 0) {
      return null
    }

    // Ambil ukuran resolusi terbesar dari foto profil terbaru
    const bestSize = firstPhotoSizes[firstPhotoSizes.length - 1]
    const file = await bot.api.getFile(bestSize.file_id)

    if (!file.file_path) {
      return null
    }

    return `https://api.telegram.org/file/bot${token}/${file.file_path}`
  } catch {
    return null
  }
}

export async function getGrammyGlobalConfig() {
  const sys = await prisma.systemIntegration.findUnique({
    where: { key: 'TELEGRAM' },
    select: {
      id: true,
      config: true
    }
  })

  const rawCfg =
    sys?.config && typeof sys.config === 'object' && !Array.isArray(sys.config)
      ? (sys.config as Record<string, unknown>)
      : {}

  const botCfg = sys?.id ? await findTelegramBotConfigRecord(sys.id) : null

  const firstNameFromConfig =
    typeof rawCfg.botFirstName === 'string' && rawCfg.botFirstName.trim()
      ? rawCfg.botFirstName.trim()
      : ''

  const resolvedUsername =
    (botCfg?.botUsername && botCfg.botUsername.trim()) ||
    (typeof rawCfg.botUsername === 'string' ? rawCfg.botUsername.trim() : '')

  const resolvedDisplayName =
    (botCfg?.displayName && botCfg.displayName.trim()) ||
    (typeof rawCfg.displayName === 'string' && rawCfg.displayName.trim()) ||
    firstNameFromConfig ||
    resolvedUsername ||
    'Bot Telegram'

  const resolvedAvatarUrl =
    typeof rawCfg.avatarUrl === 'string' && rawCfg.avatarUrl.trim()
      ? rawCfg.avatarUrl.trim()
      : typeof rawCfg.telegramPhotoUrl === 'string' && rawCfg.telegramPhotoUrl.trim()
        ? rawCfg.telegramPhotoUrl.trim()
        : null

  return {
    displayName: resolvedDisplayName,
    botFirstName: firstNameFromConfig || resolvedDisplayName,
    botUsername: resolvedUsername,
    avatarUrl: resolvedAvatarUrl,
    botId:
      (botCfg?.botId && botCfg.botId.trim()) ||
      (typeof rawCfg.botId === 'string' && rawCfg.botId.trim() ? rawCfg.botId.trim() : null),
    welcomeMessage:
      (botCfg?.welcomeMessage && botCfg.welcomeMessage.trim()) ||
      (typeof rawCfg.welcomeMessage === 'string' && rawCfg.welcomeMessage.trim()
        ? rawCfg.welcomeMessage.trim()
        : DEFAULT_TELEGRAM_WELCOME),
    linkedSuccessText:
      (botCfg?.linkedSuccessText && botCfg.linkedSuccessText.trim()) ||
      (typeof rawCfg.linkedSuccessText === 'string' && rawCfg.linkedSuccessText.trim()
        ? rawCfg.linkedSuccessText.trim()
        : DEFAULT_TELEGRAM_LINKED_TEXT),
    disableNotification:
      botCfg?.disableNotification !== undefined && botCfg?.disableNotification !== null
        ? Boolean(botCfg.disableNotification)
        : Boolean(rawCfg.disableNotification),
    disableWebPreview:
      botCfg?.disableWebPreview !== undefined && botCfg?.disableWebPreview !== null
        ? Boolean(botCfg.disableWebPreview)
        : rawCfg.disableWebPreview !== undefined
          ? Boolean(rawCfg.disableWebPreview)
          : true
  }
}

export async function syncTelegramBotProfileWithGrammy(
  customToken?: string
): Promise<SyncedTelegramBotProfile> {
  const sysConfig = await getTelegramBotConfig()
  const activeToken = customToken?.trim() || sysConfig.token

  if (!activeToken) {
    throw new Error('Bot Token Telegram belum tersedia.')
  }

  const bot = new Bot(activeToken)
  const me = await bot.api.getMe()
  const formattedUsername = me.username ? `@${me.username}` : ''
  const telegramPhotoUrl = await resolveTelegramBotPhotoUrl(bot, activeToken, me.id)
  const now = new Date()

  const sysRecord = await prisma.systemIntegration.findUnique({
    where: { key: 'TELEGRAM' },
    select: { id: true, config: true }
  })

  let finalAvatarUrl: string | null = telegramPhotoUrl

  if (sysRecord) {
    const prevCfg =
      sysRecord.config && typeof sysRecord.config === 'object' && !Array.isArray(sysRecord.config)
        ? (sysRecord.config as Record<string, unknown>)
        : {}

    const existingDisplayName =
      typeof prevCfg.displayName === 'string' && prevCfg.displayName.trim()
        ? prevCfg.displayName.trim()
        : me.first_name

    const customAvatar =
      typeof prevCfg.avatarUrl === 'string' && prevCfg.avatarUrl.trim()
        ? prevCfg.avatarUrl.trim()
        : null

    finalAvatarUrl = customAvatar || telegramPhotoUrl

    await prisma.systemIntegration.update({
      where: { id: sysRecord.id },
      data: {
        subtitle: formattedUsername ? `${me.first_name} (${formattedUsername})` : me.first_name,
        config: {
          ...prevCfg,
          botId: String(me.id),
          botFirstName: me.first_name,
          botUsername: formattedUsername || prevCfg.botUsername || '',
          displayName: existingDisplayName,
          telegramPhotoUrl,
          avatarUrl: finalAvatarUrl
        }
      }
    })

    await upsertTelegramBotConfigRecord({
      systemIntegrationId: sysRecord.id,
      botId: String(me.id),
      botUsername:
        formattedUsername || (typeof prevCfg.botUsername === 'string' ? prevCfg.botUsername : ''),
      displayName: existingDisplayName,
      syncedAt: now
    })
  }

  return {
    id: me.id,
    firstName: me.first_name,
    username: formattedUsername,
    avatarUrl: finalAvatarUrl,
    syncedAt: now.toISOString()
  }
}

export async function createTelegramBot(customToken?: string) {
  const sysConfig = await getTelegramBotConfig()
  const activeToken = customToken?.trim() || sysConfig.token

  if (!activeToken) {
    throw new Error('Bot Token Telegram belum diatur.')
  }

  const globalCfg = await getGrammyGlobalConfig()
  const bot = new Bot(activeToken)

  const replyOptions = {
    disable_notification: globalCfg.disableNotification,
    link_preview_options: { is_disabled: globalCfg.disableWebPreview }
  }

  bot.command('start', async ctx => {
    const payload = ctx.match?.trim().toUpperCase()

    if (payload && PAIRING_CODE_REGEX.test(payload)) {
      const code = PAIRING_CODE_REGEX.exec(payload)![0].toUpperCase()

      const res = await pairTelegramByCode({
        chatId: ctx.chat.id,
        username: ctx.from?.username || ctx.from?.first_name || null,
        code
      })

      if (res.status === 'not_found') {
        await ctx.reply(
          `Kode ${res.code} tidak valid atau sudah kedaluwarsa. Buat ulang kode di halaman akun Anda.`,
          replyOptions
        )

        return
      }

      await ctx.reply(`${globalCfg.linkedSuccessText} (Chat ID: ${res.chatId})`, replyOptions)

      return
    }

    await ctx.reply(globalCfg.welcomeMessage, replyOptions)
  })

  bot.command('status', async ctx => {
    const status = await getTelegramUserStatusByChatId(ctx.chat.id)

    if (!status || !status.telegramConnected) {
      await ctx.reply(
        'Chat ini belum terhubung ke akun mana pun. Kirimkan kode registrasi (DSKP-XXXXXX) dari halaman akun Anda.',
        replyOptions
      )

      return
    }

    await ctx.reply(
      `Bot: ${globalCfg.displayName}\nStatus: Terhubung\nNotifikasi: ${status.telegramEnabled ? 'Aktif' : 'Nonaktif'}`,
      replyOptions
    )
  })

  bot.hears(PAIRING_CODE_REGEX, async ctx => {
    const text = ctx.message?.text || ''
    const matched = PAIRING_CODE_REGEX.exec(text)?.[0]?.toUpperCase()

    if (!matched) return

    const res = await pairTelegramByCode({
      chatId: ctx.chat.id,
      username: ctx.from?.username || ctx.from?.first_name || null,
      code: matched
    })

    if (res.status === 'not_found') {
      await ctx.reply(
        `Kode ${res.code} tidak valid atau sudah kedaluwarsa. Silakan buat kode baru dari halaman akun Anda.`,
        replyOptions
      )

      return
    }

    await ctx.reply(`${globalCfg.linkedSuccessText} (Chat ID: ${res.chatId})`, replyOptions)
  })

  return bot
}
