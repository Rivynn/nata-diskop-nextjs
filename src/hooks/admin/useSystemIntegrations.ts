import { useCallback, useEffect, useRef, useState } from 'react'

import type { SystemIntegrationKeyType } from '@/validations/system-integrations.schema'

export type AdminIntegrationId =
  | 'whatsapp'
  | 'telegram'
  | 'discord'
  | 'email'
  | 'browser'
  | 'webhook'

export type AdminIntegrationItem = {
  id: AdminIntegrationId
  key: SystemIntegrationKeyType
  category: 'messaging' | 'notification'
  title: string
  logo: string
  subtitle: string
  connected: boolean
  enabled: boolean
  config?: Record<string, unknown>
}

export type TelegramBotProfileState = {
  id: number
  firstName: string
  username: string
  avatarUrl?: string | null
} | null

export type SystemConfigFormMap = {
  whatsapp: {
    apiUrl: string
    apiKey: string
    senderNumber: string
  }
  telegram: {
    botToken: string
    botUsername: string
    displayName: string
    avatarUrl: string
    welcomeMessage: string
    linkedSuccessText: string
  }
  discord: {
    webhookUrl: string
    username: string
  }
  email: {
    fromName: string
    fromEmail: string
    host: string
    port: string
    encryption: 'NONE' | 'TLS' | 'SSL'
    username: string
    password: string
  }
  browser: {
    appTitle: string
    iconUrl: string
  }
  webhook: {
    endpointUrl: string
    secretToken: string
    method: 'POST' | 'PUT'
  }
}

export type SystemConfigErrors = Record<string, string>

export const SYSTEM_INTEGRATIONS_API = '/api/admin/settings/integrations'
export const TELEGRAM_BOT_INFO_API = '/api/admin/settings/integrations/telegram/bot-info'

export const DEFAULT_TELEGRAM_WELCOME =
  'Halo! Kirimkan kode tautan (contoh: DSKP-XXXXXX) dari halaman akun Anda untuk menghubungkan notifikasi Telegram.'

export const DEFAULT_TELEGRAM_LINKED_TEXT =
  'Akun Anda sudah berhasil terhubung dengan notifikasi Telegram.'

const ID_TO_KEY: Record<AdminIntegrationId, SystemIntegrationKeyType> = {
  whatsapp: 'WHATSAPP',
  telegram: 'TELEGRAM',
  discord: 'DISCORD',
  email: 'EMAIL',
  browser: 'BROWSER',
  webhook: 'WEBHOOK'
}

export const INITIAL_CONFIG_FORMS: SystemConfigFormMap = {
  whatsapp: {
    apiUrl: '',
    apiKey: '',
    senderNumber: ''
  },
  telegram: {
    botToken: '',
    botUsername: '',
    displayName: 'Bot Notifikasi',
    avatarUrl: '',
    welcomeMessage: DEFAULT_TELEGRAM_WELCOME,
    linkedSuccessText: DEFAULT_TELEGRAM_LINKED_TEXT
  },
  discord: {
    webhookUrl: '',
    username: 'DISKOP Bot'
  },
  email: {
    fromName: 'Notifikasi DISKOP Banjarbaru',
    fromEmail: '',
    host: '',
    port: '587',
    encryption: 'TLS',
    username: '',
    password: ''
  },
  browser: {
    appTitle: 'DISKOP Banjarbaru',
    iconUrl: '/images/logos/diskop.png'
  },
  webhook: {
    endpointUrl: '',
    secretToken: '',
    method: 'POST'
  }
}

export const INITIAL_MESSAGING_INTEGRATIONS: AdminIntegrationItem[] = [
  {
    id: 'whatsapp',
    key: 'WHATSAPP',
    category: 'messaging',
    title: 'WhatsApp',
    logo: '/images/logos/whatsapp.png',
    subtitle: 'WhatsApp Business',
    connected: false,
    enabled: false
  },
  {
    id: 'telegram',
    key: 'TELEGRAM',
    category: 'messaging',
    title: 'Telegram',
    logo: '/images/logos/telegram.png',
    subtitle: 'Bot Notifikasi',
    connected: false,
    enabled: false
  },
  {
    id: 'discord',
    key: 'DISCORD',
    category: 'messaging',
    title: 'Discord',
    logo: '/images/logos/discord.png',
    subtitle: 'Bot Notifikasi',
    connected: false,
    enabled: false
  }
]

export const INITIAL_NOTIFICATION_INTEGRATIONS: AdminIntegrationItem[] = [
  {
    id: 'email',
    key: 'EMAIL',
    category: 'notification',
    title: 'Email',
    logo: '/images/logos/gmail.png',
    subtitle: 'Layanan Email SMTP',
    connected: false,
    enabled: false
  },
  {
    id: 'browser',
    key: 'BROWSER',
    category: 'notification',
    title: 'Browser',
    logo: '/images/logos/browser.png',
    subtitle: 'Notifikasi Internal Web',
    connected: false,
    enabled: false
  },
  {
    id: 'webhook',
    key: 'WEBHOOK',
    category: 'notification',
    title: 'Webhook',
    logo: '/images/logos/webhook.png',
    subtitle: 'Layanan Notifikasi Eksternal',
    connected: false,
    enabled: false
  }
]

type ApiListItem = {
  key: SystemIntegrationKeyType
  title?: string
  subtitle?: string
  isConnected?: boolean
  isEnabled?: boolean
  config?: Record<string, unknown>
}

type ApiResponseBody = {
  success?: boolean
  message?: string
  data?: ApiListItem[]
}

type BotInfoApiBody = {
  success?: boolean
  message?: string
  data?: {
    bot?: {
      id: number
      firstName: string
      username?: string
      avatarUrl?: string | null
    } | null
    config?: Partial<SystemConfigFormMap['telegram']>
  }
}

const mapConfigToFormState = <K extends AdminIntegrationId>(
  id: K,
  rawConfig?: Record<string, unknown>
): SystemConfigFormMap[K] => {
  const base = { ...INITIAL_CONFIG_FORMS[id] } as Record<string, unknown>

  if (rawConfig && typeof rawConfig === 'object') {
    for (const key of Object.keys(base)) {
      const currentVal = base[key]
      const incomingVal = rawConfig[key]

      if (incomingVal !== undefined && incomingVal !== null) {
        base[key] = String(incomingVal)
      } else {
        base[key] = currentVal ?? ''
      }
    }
  }

  return base as SystemConfigFormMap[K]
}

const validateFormByProvider = (
  id: AdminIntegrationId,
  forms: SystemConfigFormMap
): SystemConfigErrors => {
  const errs: SystemConfigErrors = {}

  if (id === 'telegram') {
    const v = forms.telegram

    if (!v.botToken.trim() || v.botToken.trim().length < 10) {
      errs.botToken = 'Token bot wajib diisi (minimal 10 karakter).'
    }

    if (!v.displayName.trim()) {
      errs.displayName = 'Nama bot wajib diisi.'
    }
  }

  if (id === 'email') {
    const v = forms.email
    const portNum = Number(v.port)

    if (!v.fromName.trim()) {
      errs.fromName = 'Nama pengirim wajib diisi.'
    }

    if (v.fromEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.fromEmail.trim())) {
      errs.fromEmail = 'Format alamat email pengirim tidak valid.'
    }

    if (!v.host.trim() || v.host.trim().length < 3) {
      errs.host = 'SMTP Host wajib diisi.'
    }

    if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
      errs.port = 'Port harus berupa angka 1–65535.'
    }

    if (!['NONE', 'TLS', 'SSL'].includes(v.encryption)) {
      errs.encryption = 'Pilih enkripsi NONE, TLS, atau SSL.'
    }

    if (!v.username.trim()) {
      errs.username = 'Username SMTP wajib diisi.'
    }

    if (!v.password) {
      errs.password = 'Password SMTP wajib diisi.'
    }
  }

  if (id === 'discord') {
    const v = forms.discord

    if (
      !/^https:\/\/(discord\.com|discordapp\.com)\/api\/webhooks\/\d+\/[\w-]+$/i.test(
        v.webhookUrl.trim()
      )
    ) {
      errs.webhookUrl = 'Format URL Webhook Discord tidak valid.'
    }
  }

  if (id === 'whatsapp') {
    const v = forms.whatsapp

    try {
      new URL(v.apiUrl.trim())
    } catch {
      errs.apiUrl = 'URL API WhatsApp tidak valid.'
    }

    if (!v.apiKey.trim() || v.apiKey.trim().length < 4) {
      errs.apiKey = 'API Key WhatsApp wajib diisi.'
    }

    if (!v.senderNumber.trim() || v.senderNumber.trim().length < 8) {
      errs.senderNumber = 'Nomor pengirim wajib diisi.'
    }
  }

  if (id === 'browser') {
    const v = forms.browser

    if (!v.appTitle.trim()) {
      errs.appTitle = 'Nama notifikasi wajib diisi.'
    }
  }

  if (id === 'webhook') {
    const v = forms.webhook

    try {
      new URL(v.endpointUrl.trim())
    } catch {
      errs.endpointUrl = 'Endpoint URL Webhook tidak valid.'
    }

    if (!v.secretToken.trim() || v.secretToken.trim().length < 6) {
      errs.secretToken = 'Secret Token minimal 6 karakter.'
    }
  }

  return errs
}

export const useSystemIntegrations = () => {
  const [messaging, setMessaging] = useState<AdminIntegrationItem[]>(INITIAL_MESSAGING_INTEGRATIONS)
  const [notifications, setNotifications] = useState<AdminIntegrationItem[]>(
    INITIAL_NOTIFICATION_INTEGRATIONS
  )
  const [forms, setForms] = useState<SystemConfigFormMap>(INITIAL_CONFIG_FORMS)

  const [selectedIntegration, setSelectedIntegration] = useState<AdminIntegrationItem | null>(null)
  const [errors, setErrors] = useState<SystemConfigErrors>({})
  const [formError, setFormError] = useState('')
  const [isConfirmed, setIsConfirmed] = useState(false)

  const [botDialogOpen, setBotDialogOpen] = useState(false)
  const [botProfile, setBotProfile] = useState<TelegramBotProfileState>(null)
  const [isLoadingBotProfile, setIsLoadingBotProfile] = useState(false)

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const controllerRef = useRef<AbortController | null>(null)

  const applyServerList = useCallback((items: ApiListItem[]) => {
    const map = new Map(items.map(item => [item.key, item]))

    setMessaging(prev =>
      prev.map(item => {
        const apiItem = map.get(item.key)

        if (!apiItem) return item

        return {
          ...item,
          title: apiItem.title || item.title,
          subtitle: apiItem.subtitle || item.subtitle,
          connected: Boolean(apiItem.isConnected),
          enabled: Boolean(apiItem.isEnabled),
          config: apiItem.config
        }
      })
    )

    setNotifications(prev =>
      prev.map(item => {
        const apiItem = map.get(item.key)

        if (!apiItem) return item

        return {
          ...item,
          title: apiItem.title || item.title,
          subtitle: apiItem.subtitle || item.subtitle,
          connected: Boolean(apiItem.isConnected),
          enabled: Boolean(apiItem.isEnabled),
          config: apiItem.config
        }
      })
    )

    setForms(prev => {
      const next = { ...prev }

      ;(Object.keys(ID_TO_KEY) as AdminIntegrationId[]).forEach(id => {
        const apiItem = map.get(ID_TO_KEY[id])

        if (apiItem?.config) {
          ;(next[id] as Record<string, unknown>) = mapConfigToFormState(id, apiItem.config)
        }
      })

      return next
    })
  }, [])

  const fetchIntegrations = useCallback(async () => {
    controllerRef.current?.abort()
    const controller = new AbortController()

    controllerRef.current = controller

    try {
      setIsLoading(true)

      const response = await fetch(SYSTEM_INTEGRATIONS_API, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal
      })

      const contentType = response.headers.get('content-type') || ''

      if (!contentType.includes('application/json')) return

      const json = (await response.json()) as ApiResponseBody

      if (controller.signal.aborted || !response.ok || !Array.isArray(json.data)) return

      applyServerList(json.data)
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      console.error('Failed to load system integrations:', err)
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false)
      }
    }
  }, [applyServerList])

  useEffect(() => {
    fetchIntegrations()

    return () => {
      controllerRef.current?.abort()
    }
  }, [fetchIntegrations])

  const openConfigDialog = useCallback((item: AdminIntegrationItem) => {
    setSelectedIntegration(item)
    setErrors({})
    setFormError('')
    setIsConfirmed(false)
    setForms(prev => ({
      ...prev,
      [item.id]: mapConfigToFormState(item.id, item.config)
    }))
  }, [])

  const closeConfigDialog = useCallback(() => {
    if (isSaving) return
    setSelectedIntegration(null)
    setErrors({})
    setFormError('')
    setIsConfirmed(false)
  }, [isSaving])

  const fetchTelegramBotProfileInfo = useCallback(async (overrideToken?: string) => {
    setIsLoadingBotProfile(true)
    setFormError('')

    try {
      const params = new URLSearchParams()

      if (overrideToken && overrideToken.trim() && !overrideToken.startsWith('••••')) {
        params.set('token', overrideToken.trim())
      }

      const url = params.toString()
        ? `${TELEGRAM_BOT_INFO_API}?${params.toString()}`
        : TELEGRAM_BOT_INFO_API

      const response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' }
      })

      const json = (await response.json().catch(() => null)) as BotInfoApiBody | null

      if (!response.ok || json?.success === false) {
        throw new Error(json?.message || 'Gagal mengambil informasi bot.')
      }

      if (json?.data?.bot) {
        setBotProfile({
          id: json.data.bot.id,
          firstName: json.data.bot.firstName,
          username: json.data.bot.username || '',
          avatarUrl: json.data.bot.avatarUrl ?? null
        })
      } else {
        setBotProfile(null)
      }

      if (json?.data?.config) {
        setForms(prev => ({
          ...prev,
          telegram: {
            ...prev.telegram,
            botToken: json.data?.config?.botToken ?? prev.telegram.botToken ?? '',
            botUsername: json.data?.config?.botUsername ?? prev.telegram.botUsername ?? '',
            displayName:
              json.data?.config?.displayName ??
              json.data?.bot?.firstName ??
              prev.telegram.displayName ??
              'Bot Notifikasi',
            avatarUrl: json.data?.config?.avatarUrl ?? prev.telegram.avatarUrl ?? '',
            welcomeMessage:
              json.data?.config?.welcomeMessage ??
              prev.telegram.welcomeMessage ??
              DEFAULT_TELEGRAM_WELCOME,
            linkedSuccessText:
              json.data?.config?.linkedSuccessText ??
              prev.telegram.linkedSuccessText ??
              DEFAULT_TELEGRAM_LINKED_TEXT
          }
        }))
      }
    } catch (err) {
      setBotProfile(null)
      setFormError(err instanceof Error ? err.message : 'Gagal memuat informasi bot.')
    } finally {
      setIsLoadingBotProfile(false)
    }
  }, [])

  const openTelegramBotDialog = useCallback(
    async (item: AdminIntegrationItem) => {
      if (!item.connected) {
        openConfigDialog(item)

        return
      }

      setErrors({})
      setFormError('')
      setIsConfirmed(false)
      setForms(prev => ({
        ...prev,
        telegram: mapConfigToFormState('telegram', item.config)
      }))
      setBotDialogOpen(true)
      await fetchTelegramBotProfileInfo()
    },
    [openConfigDialog, fetchTelegramBotProfileInfo]
  )

  const closeTelegramBotDialog = useCallback(() => {
    if (isSaving) return
    setBotDialogOpen(false)
    setErrors({})
    setFormError('')
    setIsConfirmed(false)
  }, [isSaving])

  const handleFieldChange = useCallback(
    <K extends AdminIntegrationId, F extends keyof SystemConfigFormMap[K]>(
      provider: K,
      field: F,
      value: SystemConfigFormMap[K][F]
    ) => {
      setForms(prev => ({
        ...prev,
        [provider]: {
          ...prev[provider],
          [field]: value
        }
      }))
      setErrors(prev => {
        const next = { ...prev }

        delete next[String(field)]

        return next
      })
      setFormError('')
    },
    []
  )

  const handleConfirmChange = useCallback((checked: boolean) => {
    setIsConfirmed(Boolean(checked))
    if (checked) {
      setErrors(prev => {
        const next = { ...prev }

        delete next.confirmed

        return next
      })
      setFormError('')
    }
  }, [])

  const saveIntegrationConfig = useCallback(async (): Promise<boolean> => {
    if (!selectedIntegration) return false

    const id = selectedIntegration.id
    const fieldErrs = validateFormByProvider(id, forms)
    const nextErrs: SystemConfigErrors = { ...fieldErrs }

    if (!isConfirmed) {
      nextErrs.confirmed = 'Centang konfirmasi terlebih dahulu sebelum menyimpan.'
    }

    setErrors(nextErrs)

    if (Object.keys(nextErrs).length > 0) {
      setFormError(nextErrs.confirmed || 'Periksa kembali data yang belum sesuai.')

      return false
    }

    setIsSaving(true)
    setFormError('')

    try {
      const rawProviderConfig = forms[id] as Record<string, unknown>
      const normalizedConfig: Record<string, unknown> =
        id === 'email'
          ? {
            ...rawProviderConfig,
            port: Number(forms.email.port)
          }
          : rawProviderConfig

      const response = await fetch(SYSTEM_INTEGRATIONS_API, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          key: selectedIntegration.key,
          isEnabled: true,
          confirmed: true,
          config: normalizedConfig
        })
      })

      const contentType = response.headers.get('content-type') || ''
      const json = contentType.includes('application/json')
        ? ((await response.json()) as ApiResponseBody)
        : null

      if (!response.ok || json?.success === false) {
        throw new Error(json?.message || 'Gagal menyimpan pengaturan.')
      }

      if (Array.isArray(json?.data)) {
        applyServerList(json.data)
      }

      setSelectedIntegration(null)
      setIsConfirmed(false)

      return true
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.')

      return false
    } finally {
      setIsSaving(false)
    }
  }, [selectedIntegration, forms, isConfirmed, applyServerList])

  const saveTelegramBotConfig = useCallback(async (): Promise<boolean> => {
    const nextErrs: SystemConfigErrors = {}

    if (!forms.telegram.displayName.trim()) {
      nextErrs.displayName = 'Nama bot wajib diisi.'
    }

    if (!isConfirmed) {
      nextErrs.confirmed = 'Centang konfirmasi terlebih dahulu sebelum menyimpan perubahan.'
    }

    setErrors(nextErrs)

    if (Object.keys(nextErrs).length > 0) {
      setFormError(nextErrs.confirmed || 'Periksa kembali pengaturan bot.')

      return false
    }

    setIsSaving(true)
    setFormError('')

    try {
      const response = await fetch(SYSTEM_INTEGRATIONS_API, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          key: 'TELEGRAM',
          isEnabled: true,
          confirmed: true,
          config: forms.telegram
        })
      })

      const json = (await response.json().catch(() => null)) as ApiResponseBody | null

      if (!response.ok || json?.success === false) {
        throw new Error(json?.message || 'Gagal menyimpan pengaturan bot.')
      }

      if (Array.isArray(json?.data)) {
        applyServerList(json.data)
      }

      setBotDialogOpen(false)
      setIsConfirmed(false)

      return true
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan bot.')

      return false
    } finally {
      setIsSaving(false)
    }
  }, [forms.telegram, isConfirmed, applyServerList])

  const toggleIntegration = useCallback(async (id: AdminIntegrationId) => {
    const key = ID_TO_KEY[id]
    let nextEnabled = false

    setMessaging(prev =>
      prev.map(item => {
        if (item.id === id) {
          nextEnabled = !item.enabled

          return { ...item, enabled: nextEnabled }
        }

        return item
      })
    )

    setNotifications(prev =>
      prev.map(item => {
        if (item.id === id) {
          nextEnabled = !item.enabled

          return { ...item, enabled: nextEnabled }
        }

        return item
      })
    )

    await fetch(SYSTEM_INTEGRATIONS_API, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({
        key,
        isEnabled: nextEnabled,
        confirmed: true
      })
    }).catch(() => null)
  }, [])

  return {
    messaging,
    notifications,
    forms,
    selectedIntegration,
    errors,
    formError,
    isConfirmed,
    botDialogOpen,
    botProfile,
    isLoadingBotProfile,
    isLoading,
    isSaving,
    fetchIntegrations,
    openConfigDialog,
    closeConfigDialog,
    openTelegramBotDialog,
    closeTelegramBotDialog,
    fetchTelegramBotProfileInfo,
    handleFieldChange,
    handleConfirmChange,
    saveIntegrationConfig,
    saveTelegramBotConfig,
    toggleIntegration
  }
}
