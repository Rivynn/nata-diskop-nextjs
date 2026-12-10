export type RecentDeviceItem = {
  id: string
  browserName: string
  osName: string
  deviceType: 'desktop' | 'mobile' | 'tablet' | 'unknown'
  deviceName: string
  location: string
  activity: string
  isCurrent?: boolean
}

export type RecentDevicesResponse = {
  success?: boolean
  message?: string
  data?: RecentDeviceItem[]
}

export const DEVICES_API = '/api/account/devices'
