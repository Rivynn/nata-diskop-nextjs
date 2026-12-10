import type { RecentDeviceItem } from '@/types/devices'

export const parseUserAgent = (ua?: string | null) => {
  const userAgent = ua || ''

  let browser = 'Browser'

  if (/Edg\//i.test(userAgent)) browser = 'Edge'
  else if (/OPR\//i.test(userAgent) || /Opera/i.test(userAgent)) browser = 'Opera'
  else if (/Chrome\//i.test(userAgent) && !/Chromium/i.test(userAgent)) browser = 'Chrome'
  else if (/Safari\//i.test(userAgent) && !/Chrome/i.test(userAgent)) browser = 'Safari'
  else if (/Firefox\//i.test(userAgent)) browser = 'Firefox'

  let os = 'Perangkat Lain'
  let deviceType: RecentDeviceItem['deviceType'] = 'unknown'
  let deviceName = 'Perangkat Web'

  if (/iPhone/i.test(userAgent)) {
    os = 'iPhone'
    deviceType = 'mobile'
    deviceName = 'iPhone'
  } else if (/iPad/i.test(userAgent)) {
    os = 'iPadOS'
    deviceType = 'tablet'
    deviceName = 'iPad'
  } else if (/Android/i.test(userAgent)) {
    os = 'Android'
    deviceType = 'mobile'
    const modelMatch = /Android[^;)]*;\s*([^;)]+)\s+Build/i.exec(userAgent)

    deviceName = modelMatch?.[1]?.trim() || 'Perangkat Android'
  } else if (/Windows NT/i.test(userAgent)) {
    os = 'Windows'
    deviceType = 'desktop'
    deviceName = 'PC / Laptop Windows'
  } else if (/Macintosh|Mac OS X/i.test(userAgent)) {
    os = 'macOS'
    deviceType = 'desktop'
    deviceName = 'Mac'
  } else if (/Linux/i.test(userAgent)) {
    os = 'Linux'
    deviceType = 'desktop'
    deviceName = 'PC Linux'
  }

  return {
    browserName: `${browser} di ${os}`,
    osName: os,
    deviceType,
    deviceName
  }
}

export const getDeviceIconClass = (deviceType: RecentDeviceItem['deviceType'], osName: string) => {
  if (deviceType === 'mobile' && /iPhone|iPad/i.test(osName)) {
    return 'tabler-device-mobile text-error'
  }

  if (deviceType === 'mobile' || /Android/i.test(osName)) {
    return 'tabler-brand-android text-success'
  }

  if (/macOS|iPadOS/i.test(osName)) {
    return 'tabler-brand-apple text-secondary'
  }

  if (/Windows/i.test(osName)) {
    return 'tabler-brand-windows text-info'
  }

  return 'tabler-device-laptop text-primary'
}

export const formatActivityTime = (dateInput: string | Date) => {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput)

  if (Number.isNaN(date.getTime())) return '-'

  const now = new Date()
  const isSameDay =
    date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate()

  const yesterday = new Date(now)

  yesterday.setDate(now.getDate() - 1)

  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate()

  const timeStr = date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })

  if (isSameDay) return `Hari ini, ${timeStr}`
  if (isYesterday) return `Kemarin, ${timeStr}`

  const dateStr = date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })

  return `${dateStr}, ${timeStr}`
}
