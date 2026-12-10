import { prisma } from '@/libs/prisma'
import { requireAdminUserId, SystemIntegrationError } from '@/services/system-integrations.service'
import type { SaveGeneralSettingsInput } from '@/validations/general-settings.schema'
import type { RequestMeta } from '@/services/auth.service'

export type GeneralSettingsDTO = {
  applicationName: string
  institutionName: string
  email: string
  phoneNumber: string
  address: string
  description: string
  logoUrl: string
  updatedAt: string | null
}

export const DEFAULT_GENERAL_SETTINGS: GeneralSettingsDTO = {
  applicationName: 'DISKOP',
  institutionName: 'Dinas Koperasi, Usaha Mikro, Perdagangan dan Perindustrian',
  email: 'diskop@banjarbarukota.go.id',
  phoneNumber: '0511-xxxxxxx',
  address: 'Kota Banjarbaru, Kalimantan Selatan',
  description:
    'Platform pelatihan dan pengembangan kompetensi yang dikelola oleh Pemerintah Kota Banjarbaru.',
  logoUrl: '/images/logos/diskop-favicon.png',
  updatedAt: null
}

type GeneralSettingRecord = {
  applicationName: string
  institutionName: string
  email: string
  phoneNumber: string
  address: string
  description: string
  logoUrl: string | null
  updatedAt: Date
}

function getGeneralSettingDelegate() {
  const client = prisma as unknown as {
    systemGeneralSetting?: {
      findUnique?: (args: { where: { key: string } }) => Promise<GeneralSettingRecord | null>
      upsert?: (args: {
        where: { key: string }
        create: Record<string, unknown>
        update: Record<string, unknown>
      }) => Promise<GeneralSettingRecord>
    }
  }

  return client.systemGeneralSetting
}

export async function requireGeneralSettingsAdmin(): Promise<string> {
  return requireAdminUserId()
}

export class GeneralSettingsService {
  static async getSettings(): Promise<GeneralSettingsDTO> {
    try {
      const delegate = getGeneralSettingDelegate()

      if (!delegate?.findUnique) {
        return { ...DEFAULT_GENERAL_SETTINGS }
      }

      const row = await delegate.findUnique({
        where: { key: 'DEFAULT' }
      })

      if (!row) {
        return { ...DEFAULT_GENERAL_SETTINGS }
      }

      return {
        applicationName: row.applicationName || DEFAULT_GENERAL_SETTINGS.applicationName,
        institutionName: row.institutionName || DEFAULT_GENERAL_SETTINGS.institutionName,
        email: row.email || DEFAULT_GENERAL_SETTINGS.email,
        phoneNumber: row.phoneNumber || DEFAULT_GENERAL_SETTINGS.phoneNumber,
        address: row.address || DEFAULT_GENERAL_SETTINGS.address,
        description: row.description || DEFAULT_GENERAL_SETTINGS.description,
        logoUrl: row.logoUrl?.trim() || DEFAULT_GENERAL_SETTINGS.logoUrl,
        updatedAt: row.updatedAt ? row.updatedAt.toISOString() : null
      }
    } catch (error) {
      console.error('GeneralSettingsService.getSettings fallback to default:', error)

      return { ...DEFAULT_GENERAL_SETTINGS }
    }
  }

  static async saveSettings(
    adminId: string,
    input: SaveGeneralSettingsInput,
    meta: RequestMeta = {}
  ): Promise<GeneralSettingsDTO> {
    const delegate = getGeneralSettingDelegate()

    if (!delegate?.upsert) {
      throw new SystemIntegrationError(
        'Model database SystemGeneralSetting belum siap. Jalankan migrasi dan prisma generate terlebih dahulu.',
        500
      )
    }

    const normalizedLogoUrl =
      input.logoUrl && input.logoUrl.trim() && !input.logoUrl.startsWith('data:')
        ? input.logoUrl.trim()
        : DEFAULT_GENERAL_SETTINGS.logoUrl

    const saved = await prisma.$transaction(async tx => {
      const txClient = tx as unknown as {
        systemGeneralSetting: {
          upsert: (args: {
            where: { key: string }
            create: Record<string, unknown>
            update: Record<string, unknown>
          }) => Promise<GeneralSettingRecord>
        }
      }

      const record = await txClient.systemGeneralSetting.upsert({
        where: { key: 'DEFAULT' },
        create: {
          key: 'DEFAULT',
          applicationName: input.applicationName.trim(),
          institutionName: input.institutionName.trim(),
          email: input.email.trim(),
          phoneNumber: input.phoneNumber.trim(),
          address: input.address.trim(),
          description: input.description.trim(),
          logoUrl: normalizedLogoUrl,
          updatedById: adminId
        },
        update: {
          applicationName: input.applicationName.trim(),
          institutionName: input.institutionName.trim(),
          email: input.email.trim(),
          phoneNumber: input.phoneNumber.trim(),
          address: input.address.trim(),
          description: input.description.trim(),
          logoUrl: normalizedLogoUrl,
          updatedById: adminId
        }
      })

      await tx.activityLog.create({
        data: {
          userId: adminId,
          action: 'GENERAL_SETTINGS_UPDATED',
          module: 'SYSTEM_SETTINGS',
          description: `Memperbarui pengaturan umum aplikasi (${input.applicationName.trim()})`,
          metadata: {
            applicationName: input.applicationName.trim(),
            institutionName: input.institutionName.trim()
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null
        }
      })

      return record
    })

    return {
      applicationName: saved.applicationName,
      institutionName: saved.institutionName,
      email: saved.email,
      phoneNumber: saved.phoneNumber,
      address: saved.address,
      description: saved.description,
      logoUrl: saved.logoUrl?.trim() || DEFAULT_GENERAL_SETTINGS.logoUrl,
      updatedAt: saved.updatedAt ? saved.updatedAt.toISOString() : null
    }
  }
}
