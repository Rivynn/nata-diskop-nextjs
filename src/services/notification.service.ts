import type { Prisma } from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'

export type PanelKey = 'admin' | 'staff' | 'employee' | 'participant' | 'participants' | 'trainer' | 'vendor'

export type CreateNotificationInput = {
  scope?: 'USER' | 'USERS' | 'ROLE' | 'GLOBAL'
  userId?: string | null
  userIds?: string[]
  targetRole?: string | null
  targetRoles?: string[]
  excludeUserIds?: string[]
  category?: string | null
  title: string
  subtitle: string
  href?: string | null
  hrefByPanel?: Partial<Record<PanelKey, string>>
  avatarImage?: string | null
  avatarIcon?: string | null
  avatarText?: string | null
  avatarColor?: string | null
  metadata?: Record<string, unknown> | null
  sendExternal?: boolean
  broadcastToSystemChannels?: boolean
}

export type ClientNotificationItem = {
  id: string
  receiptId: string | null
  title: string
  subtitle: string
  href: string | null
  time: string
  createdAt: string
  read: boolean
  avatarImage?: string
  avatarIcon?: string
  avatarText?: string
  avatarColor?: 'primary' | 'secondary' | 'success' | 'info' | 'warning' | 'error'
}

const ROLE_ALIASES: Record<string, string[]> = {
  ADMIN: ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'],
  STAFF: ['STAFF', 'PEGAWAI', 'EMPLOYEE'],
  PEGAWAI: ['STAFF', 'PEGAWAI', 'EMPLOYEE'],
  TRAINER: ['TRAINER', 'PELATIH', 'INSTRUCTOR'],
  PELATIH: ['TRAINER', 'PELATIH', 'INSTRUCTOR'],
  PARTICIPANT: ['PARTICIPANT', 'PESERTA'],
  PESERTA: ['PARTICIPANT', 'PESERTA'],
  VENDOR: ['VENDOR']
}

function expandRoleNames(roles: string[]): string[] {
  const expanded = new Set<string>()
  for (const r of roles) {
    const upper = r.trim().toUpperCase()
    if (!upper) continue
    expanded.add(upper)
    const aliases = ROLE_ALIASES[upper]
    if (aliases) {
      for (const a of aliases) expanded.add(a)
    }
  }
  return Array.from(expanded)
}

function getAppBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.APP_URL ||
    process.env.NEXTAUTH_URL ||
    ''
  return raw.trim().replace(/\/+$/, '')
}

function buildAbsoluteUrl(href?: string | null): string | null {
  const clean = href?.trim()
  if (!clean) return null
  if (/^https?:\/\//i.test(clean)) return clean
  const base = getAppBaseUrl()
  if (!base) return null
  return clean.startsWith('/') ? `${base}${clean}` : `${base}/${clean}`
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function normalizeWaPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  if (!digits) return raw.trim()
  if (digits.startsWith('0')) return `62${digits.slice(1)}`
  return digits
}

function getDiscordColorInt(color?: string | null): number {
  switch ((color || '').toLowerCase()) {
    case 'success':
      return 0x28c76f
    case 'warning':
      return 0xff9f43
    case 'error':
      return 0xea5455
    case 'info':
      return 0x00cfe8
    case 'secondary':
      return 0x82868b
    default:
      return 0x7367f0
  }
}

function formatRelativeTime(dateInput: Date | string): string {
  const date = new Date(dateInput)
  if (Number.isNaN(date.getTime())) return 'Baru saja'

  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000))
  if (diffSec < 60) return 'Baru saja'

  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m lalu`

  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) return `${diffHour}j lalu`

  const diffDay = Math.floor(diffHour / 24)
  if (diffDay < 7) return `${diffDay}h lalu`

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

function normalizeAvatarColor(raw?: string | null): ClientNotificationItem['avatarColor'] {
  const c = (raw || '').toLowerCase()

  if (
    c === 'primary' ||
    c === 'secondary' ||
    c === 'success' ||
    c === 'info' ||
    c === 'warning' ||
    c === 'error'
  ) {
    return c
  }

  return 'primary'
}

function detectPanelFromPathname(pathname?: string | null): PanelKey | null {
  const clean = String(pathname || '').trim().toLowerCase()
  if (!clean) return null

  if (clean === '/admin' || clean.startsWith('/admin/')) return 'admin'
  if (clean === '/staff' || clean.startsWith('/staff/')) return 'staff'
  if (clean === '/employee' || clean.startsWith('/employee/')) return 'staff'
  if (clean === '/participant' || clean.startsWith('/participant/')) return 'participant'
  if (clean === '/participants' || clean.startsWith('/participants/')) return 'participant'
  if (clean === '/trainer' || clean.startsWith('/trainer/')) return 'trainer'
  if (clean === '/vendor' || clean.startsWith('/vendor/')) return 'vendor'

  return null
}

function detectPanelFromRole(roleNames: string[]): PanelKey {
  const upper = roleNames.map(r => r.toUpperCase())
  if (upper.includes('ADMIN') || upper.includes('SUPER_ADMIN') || upper.includes('SUPERADMIN')) {
    return 'admin'
  }
  if (upper.includes('STAFF') || upper.includes('PEGAWAI') || upper.includes('EMPLOYEE')) {
    return 'staff'
  }
  if (upper.includes('TRAINER') || upper.includes('PELATIH')) return 'trainer'
  if (upper.includes('VENDOR')) return 'vendor'

  return 'participant'
}

function resolveHrefForUser(params: {
  rawHref: string | null
  metadata: unknown
  roleNames: string[]
  currentPathname?: string | null
}): string | null {
  const { rawHref, metadata, roleNames, currentPathname } = params
  const activePanel: PanelKey =
    detectPanelFromPathname(currentPathname) ?? detectPanelFromRole(roleNames)

  if (metadata && typeof metadata === 'object' && !Array.isArray(metadata)) {
    const metaObj = metadata as Record<string, unknown>
    const hrefByPanel = metaObj.hrefByPanel

    if (hrefByPanel && typeof hrefByPanel === 'object' && !Array.isArray(hrefByPanel)) {
      const panelMap = hrefByPanel as Record<string, unknown>
      const directMatch =
        panelMap[activePanel] ??
        (activePanel === 'staff' ? panelMap.employee : undefined) ??
        (activePanel === 'employee' ? panelMap.staff : undefined) ??
        (activePanel === 'participant' ? panelMap.participants : undefined) ??
        (activePanel === 'participants' ? panelMap.participant : undefined)

      if (typeof directMatch === 'string' && directMatch.trim()) {
        return directMatch.trim()
      }
    }
  }

  if (!rawHref) return null

  const trimmed = rawHref.trim()
  if (!trimmed.startsWith('/')) return trimmed

  const panelPrefixRegex = /^\/(admin|staff|employee|participants|participant|trainer|vendor)(\/|$)/i
  if (panelPrefixRegex.test(trimmed)) {
    const normalizedPanel =
      activePanel === 'employee'
        ? 'staff'
        : activePanel === 'participants'
          ? 'participant'
          : activePanel
    return trimmed.replace(panelPrefixRegex, (_, _matchedPanel, slashOrEnd) => {
      return `/${normalizedPanel}${slashOrEnd || ''}`
    })
  }

  return trimmed
}

async function resolveRecipientUserIds(input: CreateNotificationInput): Promise<string[]> {
  const excludeSet = new Set((input.excludeUserIds ?? []).map(id => id.trim()).filter(Boolean))
  const filterExcluded = (ids: string[]) =>
    Array.from(new Set(ids.map(id => id.trim()).filter(id => Boolean(id) && !excludeSet.has(id))))

  const scope =
    input.scope ??
    (input.userIds?.length ? 'USERS' : input.targetRoles?.length || input.targetRole ? 'ROLE' : 'USER')

  if (scope === 'USER') {
    return input.userId?.trim() ? filterExcluded([input.userId.trim()]) : []
  }

  if (scope === 'USERS') {
    return filterExcluded(input.userIds ?? [])
  }

  if (scope === 'ROLE') {
    const requestedRoles = [
      ...(input.targetRoles ?? []),
      ...(input.targetRole?.trim() ? [input.targetRole.trim()] : [])
    ]
    const expandedRoles = expandRoleNames(requestedRoles)

    if (expandedRoles.length === 0) return []

    const users = await prisma.user.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        roles: {
          some: {
            role: {
              name: { in: expandedRoles },
              isActive: true
            }
          }
        }
      },
      select: { id: true }
    })

    return filterExcluded(users.map(u => u.id))
  }

  if (scope === 'GLOBAL') {
    const users = await prisma.user.findMany({
      where: { isActive: true, deletedAt: null },
      select: { id: true }
    })

    return filterExcluded(users.map(u => u.id))
  }

  return []
}

function asConfigObj(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === 'object' && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : {}
}

function asNonEmptyStr(val: unknown): string {
  return typeof val === 'string' ? val.trim() : ''
}

async function dispatchExternalChannels(
  recipientIds: string[],
  payload: {
    category: string
    title: string
    subtitle: string
    href?: string | null
    avatarColor?: string | null
    broadcastToSystemChannels?: boolean
  }
) {
  if (recipientIds.length === 0 && !payload.broadcastToSystemChannels) return

  try {
    const [sysIntegrations, telegramBot, recipients, userIntegrations] = await Promise.all([
      prisma.systemIntegration.findMany({
        where: {
          isEnabled: true,
          isConnected: true
        }
      }),
      prisma.telegramBotConfig.findFirst({
        orderBy: { updatedAt: 'desc' }
      }),
      recipientIds.length > 0
        ? prisma.user.findMany({
            where: {
              id: { in: recipientIds },
              isActive: true,
              deletedAt: null
            },
            select: {
              id: true,
              email: true,
              fullName: true
            }
          })
        : Promise.resolve(
            [] as Array<{ id: string; email: string | null; fullName: string }>
          ),
      recipientIds.length > 0
        ? prisma.userIntegration.findMany({
            where: { userId: { in: recipientIds } }
          })
        : Promise.resolve(
            [] as Awaited<ReturnType<typeof prisma.userIntegration.findMany>>
          )
    ])

    const sysMap = new Map(sysIntegrations.map(s => [s.key, s]))
    const prefMap = new Map(userIntegrations.map(u => [u.userId, u]))

    const sysBrowserCfg = asConfigObj(sysMap.get('BROWSER')?.config)
    const appTitle = asNonEmptyStr(sysBrowserCfg.appTitle) || 'DISKOP Pelatihan Banjarbaru'

    const fullUrl = buildAbsoluteUrl(payload.href)
    const categoryUpper = payload.category.toUpperCase()
    const isSensitiveCategory = categoryUpper === 'SECURITY' || categoryUpper === 'AUTH'
    const isChatCategory = categoryUpper === 'CHAT'

    // 1. TELEGRAM (Ambil token & opsi dari SystemIntegration TELEGRAM terlebih dahulu)
    const sysTelegram = sysMap.get('TELEGRAM')
    const sysTelegramCfg = asConfigObj(sysTelegram?.config)
    const botToken =
      asNonEmptyStr(sysTelegramCfg.botToken) ||
      asNonEmptyStr((telegramBot as { botToken?: unknown } | null)?.botToken) ||
      process.env.TELEGRAM_BOT_TOKEN?.trim() ||
      ''

    const telegramDisableNotif =
      typeof sysTelegramCfg.disableNotification === 'boolean'
        ? sysTelegramCfg.disableNotification
        : (telegramBot?.disableNotification ?? false)
    const telegramDisablePreview =
      typeof sysTelegramCfg.disableWebPreview === 'boolean'
        ? sysTelegramCfg.disableWebPreview
        : (telegramBot?.disableWebPreview ?? true)

    const telegramHtml = [
      `<b>[${escapeHtml(categoryUpper)}] ${escapeHtml(payload.title)}</b>`,
      escapeHtml(payload.subtitle),
      ...(fullUrl
        ? [`\n🔗 <a href="${escapeHtml(fullUrl)}">Buka di ${escapeHtml(appTitle)}</a>`]
        : payload.href
          ? [`\n📌 Rute: <code>${escapeHtml(payload.href)}</code>`]
          : []),
      `\n<i>${escapeHtml(appTitle)}</i>`
    ].join('\n')

    // 2. WHATSAPP (Ambil apiUrl, apiKey, senderNumber sesuai schema SystemIntegration WHATSAPP)
    const sysWa = sysMap.get('WHATSAPP')
    const sysWaCfg = asConfigObj(sysWa?.config)
    const waApiUrl =
      asNonEmptyStr(sysWaCfg.apiUrl) ||
      asNonEmptyStr(sysWaCfg.webhookUrl) ||
      process.env.WHATSAPP_WEBHOOK_URL?.trim() ||
      ''
    const waApiKey =
      asNonEmptyStr(sysWaCfg.apiKey) ||
      asNonEmptyStr(sysWaCfg.apiToken) ||
      process.env.WHATSAPP_API_TOKEN?.trim() ||
      ''
    const waSender = asNonEmptyStr(sysWaCfg.senderNumber)

    const waText = [
      `*[${categoryUpper}] ${payload.title}*`,
      payload.subtitle,
      ...(fullUrl ? [`\nTautan: ${fullUrl}`] : payload.href ? [`\nMenu: ${payload.href}`] : []),
      `\n_${appTitle}_`
    ].join('\n')

    // 3. DISCORD (User webhook + optional system channel untuk broadcast non-sensitif)
    const sysDiscord = sysMap.get('DISCORD')
    const sysDiscordCfg = asConfigObj(sysDiscord?.config)
    const sysDiscordUsername = asNonEmptyStr(sysDiscordCfg.username) || appTitle
    const sysDiscordWebhook = asNonEmptyStr(sysDiscordCfg.webhookUrl)

    const discordEmbedPayload = {
      username: sysDiscordUsername,
      embeds: [
        {
          title: `[${categoryUpper}] ${payload.title}`.slice(0, 250),
          description: payload.subtitle.slice(0, 2000),
          ...(fullUrl ? { url: fullUrl } : {}),
          color: getDiscordColorInt(payload.avatarColor),
          footer: { text: appTitle },
          timestamp: new Date().toISOString()
        }
      ]
    }

    // 4. EMAIL SMTP (Ambil dari SystemIntegration EMAIL atau env fallback)
    const sysEmail = sysMap.get('EMAIL')
    const sysEmailCfg = asConfigObj(sysEmail?.config)
    const smtpHost = asNonEmptyStr(sysEmailCfg.host) || process.env.SMTP_HOST?.trim() || ''
    const smtpPort = Number(sysEmailCfg.port ?? process.env.SMTP_PORT ?? 587)
    const smtpEncryption = asNonEmptyStr(sysEmailCfg.encryption).toUpperCase()
    const smtpUser = asNonEmptyStr(sysEmailCfg.username) || process.env.SMTP_USER?.trim() || ''
    const smtpPass = asNonEmptyStr(sysEmailCfg.password) || process.env.SMTP_PASS?.trim() || ''
    const smtpFromName = asNonEmptyStr(sysEmailCfg.fromName) || appTitle
    const smtpFromEmail =
      asNonEmptyStr(sysEmailCfg.fromEmail) ||
      (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(smtpUser) ? smtpUser : '') ||
      process.env.SMTP_FROM?.trim() ||
      'no-reply@banjarbarukota.go.id'

    let emailTransporter: { sendMail: (opts: Record<string, unknown>) => Promise<unknown> } | null =
      null
    if (sysEmail && smtpHost && smtpUser && smtpPass) {
      try {
        const nodemailer = await import('nodemailer')
        emailTransporter = nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: smtpEncryption === 'SSL' || smtpPort === 465,
          requireTLS: smtpEncryption === 'TLS',
          auth: {
            user: smtpUser,
            pass: smtpPass
          }
        })
      } catch (err) {
        console.error('[NOTIF_EMAIL_TRANSPORT_ERROR]:', err)
      }
    }

    const tasks: Promise<unknown>[] = []

    for (const user of recipients) {
      const pref = prefMap.get(user.id)

      // Kirim ke Telegram User jika integrasi sistem & user aktif
      if (
        sysTelegram &&
        botToken &&
        pref?.telegramEnabled &&
        pref.telegramConnected &&
        pref.telegramChatId
      ) {
        tasks.push(
          fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: pref.telegramChatId,
              text: telegramHtml,
              parse_mode: 'HTML',
              disable_notification: telegramDisableNotif,
              link_preview_options: {
                is_disabled: telegramDisablePreview
              },
              ...(fullUrl
                ? {
                    reply_markup: {
                      inline_keyboard: [[{ text: 'Buka Aplikasi', url: fullUrl }]]
                    }
                  }
                : {})
            })
          })
            .then(async res => {
              if (!res.ok) {
                const bodyText = await res.text().catch(() => '')
                console.error(`[NOTIF_TELEGRAM_HTTP_${res.status}]:`, bodyText)
              }
            })
            .catch(err => console.error('[NOTIF_TELEGRAM_ERROR]:', err))
        )
      }

      // Kirim ke WhatsApp User jika integrasi sistem & user aktif
      if (
        sysWa &&
        waApiUrl &&
        pref?.whatsappEnabled &&
        pref.whatsappConnected &&
        pref.whatsappPhone
      ) {
        const normalizedPhone = normalizeWaPhone(pref.whatsappPhone)
        tasks.push(
          fetch(waApiUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(waApiKey
                ? {
                    Authorization: waApiKey.startsWith('Bearer ') ? waApiKey : `Bearer ${waApiKey}`,
                    'x-api-key': waApiKey
                  }
                : {})
            },
            body: JSON.stringify({
              target: normalizedPhone,
              phone: normalizedPhone,
              number: normalizedPhone,
              sender: waSender || undefined,
              title: payload.title,
              category: categoryUpper,
              message: waText,
              href: fullUrl ?? payload.href ?? null
            })
          })
            .then(async res => {
              if (!res.ok) {
                const bodyText = await res.text().catch(() => '')
                console.error(`[NOTIF_WHATSAPP_HTTP_${res.status}]:`, bodyText)
              }
            })
            .catch(err => console.error('[NOTIF_WHATSAPP_ERROR]:', err))
        )
      }

      // Kirim ke Discord Webhook pribadi user jika aktif
      if (
        sysDiscord &&
        pref?.discordEnabled &&
        pref.discordConnected &&
        pref.discordWebhook
      ) {
        tasks.push(
          fetch(pref.discordWebhook, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(discordEmbedPayload)
          }).catch(err => console.error('[NOTIF_DISCORD_ERROR]:', err))
        )
      }

      // Kirim ke Email user jika SMTP SystemIntegration aktif & user menyalakan email (default true)
      if (!isChatCategory && emailTransporter && user.email && (pref ? pref.gmailEnabled : true)) {
        const safeName = escapeHtml(user.fullName || 'Pengguna')
        const safeTitle = escapeHtml(payload.title)
        const safeSubtitle = escapeHtml(payload.subtitle)
        const safeAppTitle = escapeHtml(appTitle)

        tasks.push(
          emailTransporter
            .sendMail({
              from: `"${smtpFromName}" <${smtpFromEmail}>`,
              to: user.email,
              subject: `[${categoryUpper}] ${payload.title} — ${appTitle}`,
              html: `
                <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;">
                  <div style="background: #1e293b; color: #ffffff; padding: 18px 24px;">
                    <div style="font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #93c5fd;">${escapeHtml(categoryUpper)}</div>
                    <h2 style="margin: 6px 0 0; font-size: 18px; color: #ffffff;">${safeTitle}</h2>
                  </div>
                  <div style="padding: 24px; color: #334155; line-height: 1.6;">
                    <p style="margin-top: 0;">Halo <strong>${safeName}</strong>,</p>
                    <p>${safeSubtitle}</p>
                    ${
                      fullUrl
                        ? `<p style="margin: 24px 0 8px;">
                            <a href="${escapeHtml(fullUrl)}" style="display: inline-block; padding: 10px 20px; background: #7367F0; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600;">
                              Lihat Detail di Aplikasi
                            </a>
                          </p>`
                        : ''
                    }
                  </div>
                  <div style="background: #f8fafc; padding: 14px 24px; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0;">
                    Notifikasi otomatis dari ${safeAppTitle}
                  </div>
                </div>
              `
            })
            .catch(err => console.error('[NOTIF_EMAIL_SEND_ERROR]:', err))
        )
      }
    }

    // 5. System Broadcast Channel (Discord sistem / External Webhook untuk event operasional non-sensitif)
    if (payload.broadcastToSystemChannels && !isSensitiveCategory) {
      if (sysDiscord && sysDiscordWebhook) {
        tasks.push(
          fetch(sysDiscordWebhook, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(discordEmbedPayload)
          }).catch(err => console.error('[NOTIF_SYS_DISCORD_ERROR]:', err))
        )
      }

      const sysWebhook = sysMap.get('WEBHOOK')
      const sysWebhookCfg = asConfigObj(sysWebhook?.config)
      const webhookUrl = asNonEmptyStr(sysWebhookCfg.endpointUrl)
      const webhookSecret = asNonEmptyStr(sysWebhookCfg.secretToken)
      const webhookMethod = asNonEmptyStr(sysWebhookCfg.method).toUpperCase() === 'PUT' ? 'PUT' : 'POST'

      if (sysWebhook && webhookUrl) {
        tasks.push(
          fetch(webhookUrl, {
            method: webhookMethod,
            headers: {
              'Content-Type': 'application/json',
              ...(webhookSecret
                ? {
                    'X-Webhook-Token': webhookSecret,
                    Authorization: `Bearer ${webhookSecret}`
                  }
                : {})
            },
            body: JSON.stringify({
              event: categoryUpper,
              title: payload.title,
              subtitle: payload.subtitle,
              href: fullUrl ?? payload.href ?? null,
              recipientCount: recipientIds.length,
              timestamp: new Date().toISOString()
            })
          }).catch(err => console.error('[NOTIF_SYS_WEBHOOK_ERROR]:', err))
        )
      }
    }

    if (tasks.length > 0) {
      await Promise.allSettled(tasks)
    }
  } catch (error) {
    console.error('[NOTIF_EXTERNAL_DISPATCH_ERROR]:', error)
  }
}

export class NotificationService {
  static async create(input: CreateNotificationInput) {
    const scope =
      input.scope ??
      (input.userIds?.length ? 'USERS' : input.targetRoles?.length || input.targetRole ? 'ROLE' : 'USER')
    const recipientIds = await resolveRecipientUserIds(input)
    const category = input.category?.trim().toUpperCase() || 'SYSTEM'

    const mergedMetadata: Record<string, unknown> = {
      ...(input.metadata && typeof input.metadata === 'object' && !Array.isArray(input.metadata)
        ? input.metadata
        : {}),
      ...(input.hrefByPanel ? { hrefByPanel: input.hrefByPanel } : {})
    }

    const created = await prisma.$transaction(async tx => {
      const notif = await tx.notification.create({
        data: {
          scope,
          userId: scope === 'USER' ? (recipientIds[0] ?? input.userId ?? null) : null,
          targetRole:
            scope === 'ROLE'
              ? (input.targetRole?.trim().toUpperCase() ?? input.targetRoles?.[0]?.trim().toUpperCase() ?? null)
              : null,
          category,
          title: input.title.trim().slice(0, 180),
          subtitle: input.subtitle.trim(),
          href: input.href?.trim().slice(0, 255) || null,
          avatarImage: input.avatarImage?.trim().slice(0, 255) || null,
          avatarIcon: input.avatarIcon?.trim().slice(0, 100) || 'tabler-bell',
          avatarText: input.avatarText?.trim().slice(0, 10) || null,
          avatarColor: input.avatarColor?.trim().slice(0, 30) || 'primary',
          ...(Object.keys(mergedMetadata).length > 0
            ? { metadata: mergedMetadata as Prisma.InputJsonValue }
            : {})
        }
      })

      if (recipientIds.length > 0) {
        await tx.notificationRecipient.createMany({
          data: recipientIds.map(uid => ({
            notificationId: notif.id,
            userId: uid
          })),
          skipDuplicates: true
        })

        await tx.notificationReceipt.createMany({
          data: recipientIds.map(uid => ({
            notificationId: notif.id,
            userId: uid
          })),
          skipDuplicates: true
        })
      }

      return notif
    })

    if (input.sendExternal !== false && (recipientIds.length > 0 || input.broadcastToSystemChannels)) {
      void dispatchExternalChannels(recipientIds, {
        category,
        title: created.title,
        subtitle: created.subtitle,
        href: created.href,
        avatarColor: created.avatarColor,
        broadcastToSystemChannels: input.broadcastToSystemChannels
      })
    }

    return created
  }

  /**
   * Mengirim notifikasi operasional ke seluruh Admin & Pegawai aktif (kecuali actor bila di-exclude).
   */
  static async notifyAdminsAndStaff(
    input: Omit<CreateNotificationInput, 'scope' | 'targetRole' | 'targetRoles'> & {
      adminHref?: string
      staffHref?: string
    }
  ) {
    const adminStaffIds = await resolveRecipientUserIds({
      scope: 'ROLE',
      targetRoles: ['ADMIN', 'STAFF', 'PEGAWAI'],
      excludeUserIds: input.excludeUserIds,
      title: input.title,
      subtitle: input.subtitle
    })

    if (adminStaffIds.length === 0 && !input.broadcastToSystemChannels) return null

    const adminHref = input.adminHref ?? input.href
    const staffHref =
      input.staffHref ??
      (adminHref?.startsWith('/admin') ? adminHref.replace(/^\/admin/, '/staff') : adminHref)

    return this.create({
      ...input,
      scope: 'USERS',
      userIds: adminStaffIds,
      href: adminHref,
      hrefByPanel: {
        ...(input.hrefByPanel ?? {}),
        ...(adminHref ? { admin: adminHref } : {}),
        ...(staffHref ? { staff: staffHref, employee: staffHref } : {})
      },
      broadcastToSystemChannels: input.broadcastToSystemChannels ?? true
    })
  }

  static async getUserNotifications(
    userId: string,
    options?: { limit?: number; autoMarkRead?: boolean; pathname?: string | null }
  ): Promise<ClientNotificationItem[]> {
    const limit = Math.min(Math.max(Number(options?.limit) || 20, 1), 50)
    const autoMarkRead = Boolean(options?.autoMarkRead)

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        roles: { select: { role: { select: { name: true } } } }
      }
    })

    if (!user) return []

    const rawRoleNames = user.roles.map(r => r.role.name.toUpperCase())
    const expandedRoleNames = expandRoleNames(rawRoleNames)

    const notifications = await prisma.notification.findMany({
      where: {
        OR: [
          { scope: 'GLOBAL' },
          { userId },
          { recipients: { some: { userId } } },
          ...(expandedRoleNames.length > 0
            ? [{ scope: 'ROLE' as const, targetRole: { in: expandedRoleNames } }]
            : [])
        ]
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        receipts: {
          where: { userId },
          take: 1
        }
      }
    })

    const visibleNotifs = notifications.filter(n => !n.receipts[0]?.dismissedAt)
    const now = new Date()

    if (autoMarkRead && visibleNotifs.length > 0) {
      const unreadTargets = visibleNotifs.filter(n => !n.receipts[0]?.readAt)

      if (unreadTargets.length > 0) {
        await Promise.all(
          unreadTargets.map(n =>
            prisma.notificationReceipt.upsert({
              where: {
                notificationId_userId: {
                  notificationId: n.id,
                  userId
                }
              },
              create: {
                notificationId: n.id,
                userId,
                readAt: now
              },
              update: {
                readAt: now
              }
            })
          )
        )
      }
    }

    return visibleNotifs.map(n => {
      const receipt = n.receipts[0]
      const isRead = autoMarkRead ? true : Boolean(receipt?.readAt)

      const resolvedHref = resolveHrefForUser({
        rawHref: n.href,
        metadata: n.metadata,
        roleNames: rawRoleNames,
        currentPathname: options?.pathname
      })

      return {
        id: n.id,
        receiptId: receipt?.id ?? null,
        title: n.title,
        subtitle: n.subtitle,
        href: resolvedHref,
        time: formatRelativeTime(n.createdAt),
        createdAt: n.createdAt.toISOString(),
        read: isRead,
        ...(n.avatarImage
          ? { avatarImage: n.avatarImage }
          : n.avatarText
            ? { avatarText: n.avatarText, avatarColor: normalizeAvatarColor(n.avatarColor) }
            : {
                avatarIcon: n.avatarIcon || 'tabler-bell',
                avatarColor: normalizeAvatarColor(n.avatarColor)
              })
      }
    })
  }

  static async setReadStatus(userId: string, notificationId: string, read: boolean) {
    const readAt = read ? new Date() : null

    await prisma.notificationReceipt.upsert({
      where: {
        notificationId_userId: { notificationId, userId }
      },
      create: {
        notificationId,
        userId,
        readAt
      },
      update: {
        readAt
      }
    })

    return { updated: true, read }
  }

  static async markAllReadStatus(userId: string, read: boolean) {
    const readAt = read ? new Date() : null

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        roles: { select: { role: { select: { name: true } } } }
      }
    })

    const expandedRoles = expandRoleNames((user?.roles ?? []).map(r => r.role.name))

    const notifs = await prisma.notification.findMany({
      where: {
        OR: [
          { userId },
          { recipients: { some: { userId } } },
          { scope: 'GLOBAL' },
          ...(expandedRoles.length > 0
            ? [{ scope: 'ROLE' as const, targetRole: { in: expandedRoles } }]
            : [])
        ]
      },
      select: { id: true }
    })

    if (notifs.length === 0) return { updated: true }

    await Promise.all(
      notifs.map(n =>
        prisma.notificationReceipt.upsert({
          where: {
            notificationId_userId: { notificationId: n.id, userId }
          },
          create: {
            notificationId: n.id,
            userId,
            readAt
          },
          update: {
            readAt
          }
        })
      )
    )

    return { updated: true, read }
  }

  static async dismiss(userId: string, notificationId: string) {
    await prisma.notificationReceipt.upsert({
      where: {
        notificationId_userId: { notificationId, userId }
      },
      create: {
        notificationId,
        userId,
        dismissedAt: new Date()
      },
      update: {
        dismissedAt: new Date()
      }
    })

    return { dismissed: true }
  }
}
