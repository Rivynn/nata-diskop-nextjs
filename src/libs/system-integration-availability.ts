import { prisma } from '@/libs/prisma'

export type SystemAvailabilityMap = {
  telegram: boolean
  whatsapp: boolean
  discord: boolean
  gmail: boolean
  browser: boolean
}

const DEFAULT_AVAILABILITY: SystemAvailabilityMap = {
  telegram: false,
  whatsapp: false,
  discord: false,
  gmail: false,
  browser: false
}

export async function getSystemIntegrationAvailability(): Promise<SystemAvailabilityMap> {
  try {
    const records = await prisma.systemIntegration.findMany({
      where: {
        key: {
          in: ['TELEGRAM', 'WHATSAPP', 'DISCORD', 'EMAIL', 'BROWSER']
        }
      },
      select: {
        key: true,
        isConnected: true,
        isEnabled: true
      }
    })

    const map: SystemAvailabilityMap = { ...DEFAULT_AVAILABILITY }

    for (const row of records) {
      const active = Boolean(row.isConnected && row.isEnabled)

      if (row.key === 'TELEGRAM') map.telegram = active
      if (row.key === 'WHATSAPP') map.whatsapp = active
      if (row.key === 'DISCORD') map.discord = active
      if (row.key === 'EMAIL') map.gmail = active
      if (row.key === 'BROWSER') map.browser = active
    }

    return map
  } catch (error) {
    console.error('Failed to read system integration availability:', error)

    return { ...DEFAULT_AVAILABILITY }
  }
}
