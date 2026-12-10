import { useCallback, useEffect, useRef, useState } from 'react'

import {
  GOOGLE_CONNECT_API,
  GOOGLE_DISCONNECT_API,
  INITIAL_BOT_INTEGRATIONS,
  INITIAL_CHANNELS,
  INTEGRATIONS_API
} from '@/types/integrations'
import type {
  BotIntegration,
  BotIntegrationId,
  GoogleLinkState,
  NotificationChannel
} from '@/types/integrations'

export type AvailabilityAwareBotIntegration = BotIntegration & {
  systemAvailable?: boolean
}

export type AvailabilityAwareChannel = NotificationChannel & {
  systemAvailable?: boolean
}

type SystemAvailabilityPayload = {
  telegram?: boolean
  whatsapp?: boolean
  discord?: boolean
  gmail?: boolean
  browser?: boolean
}

type IntegrationsApiResponse = {
  success?: boolean
  message?: string
  data?: {
    userEmail?: string
    availability?: SystemAvailabilityPayload
    integrations?: Partial<AvailabilityAwareBotIntegration>[]
    channels?: Partial<AvailabilityAwareChannel>[]
    googleAccount?: {
      email?: string
      isConnected?: boolean
    }
  }
}

type GoogleActionResponse = {
  success?: boolean
  message?: string
  data?: {
    authUrl?: string
  }
}

const ACCOUNT_AVAILABILITY_API = '/api/account/integrations/availability'
const UNAVAILABLE_MESSAGE = 'Layanan ini belum tersedia saat ini. Silakan coba lagi di lain waktu.'

const INITIAL_GOOGLE_STATE: GoogleLinkState = {
  email: '',
  isGmail: false,
  isConnected: false
}

const DISCORD_WEBHOOK_REGEX = /^https:\/\/(discord\.com|discordapp\.com)\/api\/webhooks\/\d+\/[\w-]+$/i

const isGmailAddress = (email?: string | null) => {
  if (!email) return false

  return /@gmail\.com$/i.test(email.trim())
}

const generatePairingCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''

  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }

  return `DSKP-${code}`
}

export const useIntegrations = () => {
  const [userEmail, setUserEmail] = useState('')
  const [integrations, setIntegrations] = useState<AvailabilityAwareBotIntegration[]>(
    INITIAL_BOT_INTEGRATIONS.map(item => ({ ...item, systemAvailable: false }))
  )
  const [channels, setChannels] = useState<AvailabilityAwareChannel[]>(
    INITIAL_CHANNELS.map(ch => ({ ...ch, systemAvailable: false }))
  )
  const [googleAccount, setGoogleAccount] = useState<GoogleLinkState>(INITIAL_GOOGLE_STATE)

  // Modal & status Google ID
  const [googleDialogOpen, setGoogleDialogOpen] = useState(false)
  const [googleDialogMode, setGoogleDialogMode] = useState<'connect' | 'disconnect'>('connect')
  const [googleNotice, setGoogleNotice] = useState('')
  const [googleError, setGoogleError] = useState('')
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)

  // Modal & status Connect Bot / Discord Webhook
  const [isLoading, setIsLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [activeItem, setActiveItem] = useState<AvailabilityAwareBotIntegration | null>(null)
  const [pairingCode, setPairingCode] = useState('')
  const [waitingTelegramBot, setWaitingTelegramBot] = useState(false)
  const [webhookUrl, setWebhookUrl] = useState('')
  const [dialogError, setDialogError] = useState('')
  const [isConnecting, setIsConnecting] = useState(false)

  // Modal konfirmasi hapus koneksi (Telegram / Discord Webhook / dll)
  const [disconnectTarget, setDisconnectTarget] = useState<AvailabilityAwareBotIntegration | null>(null)
  const [isDisconnecting, setIsDisconnecting] = useState(false)

  const fetchControllerRef = useRef<AbortController | null>(null)
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const stopTelegramPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current)
      pollTimerRef.current = null
    }
    setWaitingTelegramBot(false)
  }, [])

  const applyAvailability = useCallback((avail?: SystemAvailabilityPayload) => {
    if (!avail) return

    setIntegrations(prev =>
      prev.map(item => ({
        ...item,
        systemAvailable:
          avail[item.id] !== undefined ? Boolean(avail[item.id]) : item.systemAvailable
      }))
    )

    setChannels(prev =>
      prev.map(ch => ({
        ...ch,
        systemAvailable:
          avail[ch.id] !== undefined ? Boolean(avail[ch.id]) : ch.systemAvailable
      }))
    )
  }, [])

  const applyApiData = useCallback(
    (data: NonNullable<IntegrationsApiResponse['data']>, externalAvail?: SystemAvailabilityPayload) => {
      const resolvedEmail = data.userEmail || data.googleAccount?.email || ''
      const mergedAvail: SystemAvailabilityPayload = {
        ...data.availability,
        ...externalAvail
      }

      setUserEmail(resolvedEmail)
      setGoogleAccount({
        email: resolvedEmail,
        isGmail: isGmailAddress(resolvedEmail),
        isConnected: Boolean(data.googleAccount?.isConnected)
      })

      if (Array.isArray(data.integrations)) {
        const map = new Map(data.integrations.map(item => [item.id, item]))

        setIntegrations(prev =>
          prev.map(item => {
            const matched = map.get(item.id)
            const availFromPayload =
              matched?.systemAvailable !== undefined
                ? Boolean(matched.systemAvailable)
                : mergedAvail[item.id] !== undefined
                  ? Boolean(mergedAvail[item.id])
                  : item.systemAvailable

            return matched
              ? { ...item, ...matched, systemAvailable: availFromPayload }
              : { ...item, systemAvailable: availFromPayload }
          })
        )
      } else if (Object.keys(mergedAvail).length > 0) {
        applyAvailability(mergedAvail)
      }

      if (Array.isArray(data.channels)) {
        const map = new Map(data.channels.map(item => [item.id, item]))

        setChannels(prev =>
          prev.map(item => {
            const matched = map.get(item.id)
            const availFromPayload =
              matched?.systemAvailable !== undefined
                ? Boolean(matched.systemAvailable)
                : mergedAvail[item.id] !== undefined
                  ? Boolean(mergedAvail[item.id])
                  : item.systemAvailable

            return matched
              ? { ...item, ...matched, systemAvailable: availFromPayload }
              : { ...item, systemAvailable: availFromPayload }
          })
        )
      } else if (Object.keys(mergedAvail).length > 0) {
        applyAvailability(mergedAvail)
      }
    },
    [applyAvailability]
  )

  const fetchIntegrations = useCallback(async () => {
    fetchControllerRef.current?.abort()
    const controller = new AbortController()

    fetchControllerRef.current = controller

    try {
      setIsLoading(true)

      const [response, availRes] = await Promise.all([
        fetch(INTEGRATIONS_API, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: controller.signal
        }),
        fetch(ACCOUNT_AVAILABILITY_API, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: controller.signal
        }).catch(() => null)
      ])

      const contentType = response.headers.get('content-type') || ''
      const availJson = (await availRes?.json().catch(() => null)) as {
        success?: boolean
        data?: SystemAvailabilityPayload
      } | null

      if (!contentType.includes('application/json')) return

      const json = (await response.json()) as IntegrationsApiResponse

      if (controller.signal.aborted || !response.ok || !json.data) return

      applyApiData(json.data, availJson?.data)
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      console.error('Failed to fetch integrations:', err)
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false)
      }
    }
  }, [applyApiData])

  useEffect(() => {
    fetchIntegrations()

    return () => {
      fetchControllerRef.current?.abort()
      stopTelegramPolling()
    }
  }, [fetchIntegrations, stopTelegramPolling])

  const openConnectDialog = useCallback(
    (item: AvailabilityAwareBotIntegration) => {
      stopTelegramPolling()
      setActiveItem(item)
      setPairingCode('')
      setWebhookUrl(item.webhookUrl ?? '')
      setDialogError(item.systemAvailable === false ? UNAVAILABLE_MESSAGE : '')
      setDialogOpen(true)
    },
    [stopTelegramPolling]
  )

  const closeConnectDialog = useCallback(() => {
    if (isConnecting && !waitingTelegramBot) return
    stopTelegramPolling()
    setDialogOpen(false)
    setActiveItem(null)
    setPairingCode('')
    setWebhookUrl('')
    setDialogError('')
  }, [isConnecting, waitingTelegramBot, stopTelegramPolling])

  const submitConnect = useCallback(async () => {
    if (!activeItem) return
    setDialogError('')

    if (activeItem.systemAvailable === false) {
      setDialogError(UNAVAILABLE_MESSAGE)

      return
    }

    // Discord Webhook
    if (activeItem.id === 'discord') {
      const trimmed = webhookUrl.trim()

      if (!trimmed) {
        setDialogError('Webhook URL Discord wajib diisi.')

        return
      }

      if (!DISCORD_WEBHOOK_REGEX.test(trimmed)) {
        setDialogError('Format URL Webhook Discord tidak valid.')

        return
      }

      setIsConnecting(true)

      try {
        const response = await fetch(INTEGRATIONS_API, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            type: 'bot',
            id: 'discord',
            action: 'connect',
            webhookUrl: trimmed
          })
        })

        const json = (await response.json().catch(() => null)) as IntegrationsApiResponse | null

        if (!response.ok || json?.success === false) {
          throw new Error(json?.message || 'Gagal menghubungkan Discord Webhook.')
        }

        if (json?.data) {
          applyApiData(json.data)
        } else {
          setIntegrations(prev =>
            prev.map(item =>
              item.id === 'discord'
                ? {
                  ...item,
                  isConnected: true,
                  enabled: true,
                  webhookUrl: trimmed,
                  accountLabel: 'Webhook Terhubung'
                }
                : item
            )
          )
        }

        setDialogOpen(false)
        setActiveItem(null)
        setWebhookUrl('')
      } catch (err) {
        setDialogError(err instanceof Error ? err.message : 'Gagal menghubungkan Discord Webhook.')
      } finally {
        setIsConnecting(false)
      }

      return
    }

    // Telegram: generate kode registrasi & tunggu bot menerima chat dari user
    if (activeItem.id === 'telegram') {
      setIsConnecting(true)
      const code = generatePairingCode()

      setPairingCode(code)
      setWaitingTelegramBot(true)

      try {
        const response = await fetch(INTEGRATIONS_API, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            provider: 'telegram',
            pairingCode: code
          })
        })

        const json = (await response.json().catch(() => null)) as IntegrationsApiResponse | null

        if (!response.ok || json?.success === false) {
          throw new Error(json?.message || 'Gagal membuat kode registrasi Telegram.')
        }

        stopTelegramPolling()
        let attempts = 0

        pollTimerRef.current = setInterval(async () => {
          attempts += 1

          try {
            const pollRes = await fetch(INTEGRATIONS_API, {
              method: 'GET',
              headers: { Accept: 'application/json' }
            })
            const pollJson = (await pollRes.json().catch(() => null)) as IntegrationsApiResponse | null
            const tg = pollJson?.data?.integrations?.find(i => i.id === 'telegram')

            if (tg?.isConnected) {
              if (pollJson?.data) applyApiData(pollJson.data)
              stopTelegramPolling()
              setIsConnecting(false)
              setDialogOpen(false)
              setActiveItem(null)
              setPairingCode('')

              return
            }
          } catch {
            // abaikan error sementara saat polling
          }

          if (attempts >= 40) {
            stopTelegramPolling()
            setIsConnecting(false)
            setDialogError(
              'Belum terdeteksi pesan ke bot Telegram. Pastikan Anda sudah mengirim kode ke bot lalu coba cek lagi.'
            )
          }
        }, 3000)
      } catch (err) {
        stopTelegramPolling()
        setIsConnecting(false)
        setDialogError(err instanceof Error ? err.message : 'Gagal membuat kode registrasi Telegram.')
      }

      return
    }

    // WhatsApp (tetap didukung bila diperlukan)
    setIsConnecting(true)
    const code = generatePairingCode()

    setPairingCode(code)

    try {
      await fetch(INTEGRATIONS_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          provider: activeItem.id,
          pairingCode: code
        })
      }).catch(() => null)

      setTimeout(() => {
        setIntegrations(prev =>
          prev.map(item =>
            item.id === activeItem.id
              ? {
                ...item,
                isConnected: true,
                enabled: true,
                accountLabel: 'Bot WhatsApp Aktif'
              }
              : item
          )
        )
        setIsConnecting(false)

        setTimeout(() => {
          setDialogOpen(false)
          setActiveItem(null)
          setPairingCode('')
        }, 600)
      }, 1000)
    } catch {
      setIsConnecting(false)
      setDialogError('Gagal menghubungkan bot. Silakan coba lagi.')
    }
  }, [activeItem, webhookUrl, applyApiData, stopTelegramPolling])

  // Buka modal konfirmasi sebelum hapus data Telegram / Discord Webhook
  const openDisconnectDialog = useCallback((item: AvailabilityAwareBotIntegration) => {
    setDisconnectTarget(item)
  }, [])

  const closeDisconnectDialog = useCallback(() => {
    if (isDisconnecting) return
    setDisconnectTarget(null)
  }, [isDisconnecting])

  const confirmDisconnect = useCallback(async () => {
    if (!disconnectTarget) return
    const targetId = disconnectTarget.id

    setIsDisconnecting(true)

    try {
      const response = await fetch(INTEGRATIONS_API, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ type: 'bot', id: targetId, action: 'disconnect' })
      })

      const json = (await response.json().catch(() => null)) as IntegrationsApiResponse | null

      if (json?.data) {
        applyApiData(json.data)
      } else {
        setIntegrations(prev =>
          prev.map(item =>
            item.id === targetId
              ? {
                ...item,
                isConnected: false,
                enabled: false,
                accountLabel: undefined,
                webhookUrl: undefined
              }
              : item
          )
        )
      }

      setDisconnectTarget(null)
    } finally {
      setIsDisconnecting(false)
    }
  }, [disconnectTarget, applyApiData])

  const disconnectBot = useCallback(
    async (id: BotIntegrationId) => {
      const found = integrations.find(item => item.id === id)

      if (found) {
        setDisconnectTarget(found)
      }
    },
    [integrations]
  )

  const toggleBotEnabled = useCallback(
    async (id: BotIntegrationId) => {
      const target = integrations.find(item => item.id === id)

      if (!target || target.systemAvailable === false || !target.isConnected) return

      const nextEnabled = !target.enabled

      setIntegrations(prev =>
        prev.map(item => {
          if (item.id === id && item.isConnected && item.systemAvailable !== false) {
            return { ...item, enabled: nextEnabled }
          }

          return item
        })
      )

      await fetch(INTEGRATIONS_API, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ type: 'bot', id, action: 'toggle', enabled: nextEnabled })
      }).catch(() => null)
    },
    [integrations]
  )

  const toggleChannelEnabled = useCallback(
    async (id: NotificationChannel['id']) => {
      const target = channels.find(item => item.id === id)

      if (!target || target.systemAvailable === false) return

      const nextEnabled = !target.enabled

      setChannels(prev =>
        prev.map(item => {
          if (item.id === id && item.systemAvailable !== false) {
            return { ...item, enabled: nextEnabled }
          }

          return item
        })
      )

      await fetch(INTEGRATIONS_API, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ type: 'channel', id, enabled: nextEnabled })
      }).catch(() => null)
    },
    [channels]
  )

  const openGoogleDialog = useCallback((mode: 'connect' | 'disconnect') => {
    setGoogleError('')
    setGoogleNotice('')
    setGoogleDialogMode(mode)
    setGoogleDialogOpen(true)
  }, [])

  const closeGoogleDialog = useCallback(() => {
    if (isGoogleLoading) return
    setGoogleDialogOpen(false)
    setGoogleError('')
  }, [isGoogleLoading])

  const confirmGoogleAction = useCallback(async () => {
    setGoogleError('')
    setGoogleNotice('')

    if (googleDialogMode === 'disconnect') {
      setIsGoogleLoading(true)

      try {
        await fetch(GOOGLE_DISCONNECT_API, {
          method: 'POST',
          headers: { Accept: 'application/json' }
        }).catch(() => null)

        setGoogleAccount(prev => ({ ...prev, isConnected: false }))
        setGoogleNotice('Koneksi Google ID dilepas.')
        setGoogleDialogOpen(false)
      } finally {
        setIsGoogleLoading(false)
      }

      return
    }

    if (!googleAccount.email.trim()) {
      setGoogleError('Belum ada email terdaftar di database.')

      return
    }

    if (!googleAccount.isGmail) {
      setGoogleError(
        `Email terdaftar (${googleAccount.email}) bukan @gmail.com. Gunakan Gmail yang terdaftar untuk menghubungkan Google ID.`
      )

      return
    }

    setIsGoogleLoading(true)

    try {
      const response = await fetch(GOOGLE_CONNECT_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ expectedEmail: googleAccount.email })
      })

      const contentType = response.headers.get('content-type') || ''

      if (contentType.includes('application/json')) {
        const json = (await response.json()) as GoogleActionResponse

        if (!response.ok || json.success === false) {
          throw new Error(json.message || 'Gagal menghubungkan Google ID.')
        }

        if (json.data?.authUrl) {
          window.location.href = json.data.authUrl

          return
        }
      }

      setGoogleAccount(prev => ({ ...prev, isConnected: true }))
      setGoogleNotice(`Google ID (${googleAccount.email}) berhasil dihubungkan untuk login Google.`)
      setGoogleDialogOpen(false)
    } catch (err) {
      setGoogleError(err instanceof Error ? err.message : 'Gagal menghubungkan Google ID.')
    } finally {
      setIsGoogleLoading(false)
    }
  }, [googleAccount, googleDialogMode])

  return {
    userEmail,
    integrations,
    channels,
    googleAccount,
    googleDialogOpen,
    googleDialogMode,
    googleNotice,
    googleError,
    isGoogleLoading,
    isLoading,
    dialogOpen,
    activeItem,
    pairingCode,
    waitingTelegramBot,
    webhookUrl,
    dialogError,
    isConnecting,
    disconnectTarget,
    isDisconnecting,
    setWebhookUrl,
    openConnectDialog,
    closeConnectDialog,
    submitConnect,
    openDisconnectDialog,
    closeDisconnectDialog,
    confirmDisconnect,
    disconnectBot,
    toggleBotEnabled,
    toggleChannelEnabled,
    openGoogleDialog,
    closeGoogleDialog,
    confirmGoogleAction,
    refetch: fetchIntegrations
  }
}
