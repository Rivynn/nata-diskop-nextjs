export type BotIntegrationId = 'telegram' | 'whatsapp' | 'discord'

export type BotIntegration = {
  id: BotIntegrationId
  title: string
  logo: string
  subtitle: string
  enabled: boolean
  isConnected: boolean
  accountLabel?: string
  webhookUrl?: string
}

export type NotificationChannel = {
  id: 'gmail' | 'browser'
  title: string
  logo?: string
  icon?: string
  subtitle: string
  enabled: boolean
}

export const INTEGRATIONS_API = '/api/account/integrations'

export const INITIAL_BOT_INTEGRATIONS: BotIntegration[] = [
  {
    id: 'telegram',
    title: 'Telegram',
    logo: '/images/logos/telegram.png',
    subtitle: 'Terima notifikasi melalui bot Telegram',
    enabled: false,
    isConnected: false
  },
  {
    id: 'whatsapp',
    title: 'WhatsApp',
    logo: '/images/logos/whatsapp.png',
    subtitle: 'Terima notifikasi melalui bot WhatsApp',
    enabled: false,
    isConnected: false
  },
  {
    id: 'discord',
    title: 'Discord Webhook',
    logo: '/images/logos/discord.png',
    subtitle: 'Kirim notifikasi ke channel Discord',
    enabled: false,
    isConnected: false
  }
]

export const INITIAL_CHANNELS: NotificationChannel[] = [
  {
    id: 'gmail',
    title: 'Gmail',
    logo: '/images/logos/google.png',
    subtitle: 'Terima notifikasi melalui email akun',
    enabled: true
  },
  {
    id: 'browser',
    title: 'Notifikasi Browser',
    icon: 'tabler-browser',
    subtitle: 'Tampilkan notifikasi langsung di browser',
    enabled: false
  }
]



export type GoogleLinkState = {
  email: string
  isGmail: boolean
  isConnected: boolean
}

export const GOOGLE_CONNECT_API = '/api/account/integrations/google/connect'
export const GOOGLE_DISCONNECT_API = '/api/account/integrations/google/disconnect'
