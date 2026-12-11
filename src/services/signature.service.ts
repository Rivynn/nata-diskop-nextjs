import { mkdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import { NotificationService, type PanelKey } from '@/services/notification.service'
import type { CreateSignatureInput } from '@/validations/signature.schema'
import type { RequestMeta } from '@/services/auth.service'

export class SignatureError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400
  ) {
    super(message)
  }
}

export type SignatureVersionDTO = {
  id: string
  publicId: string
  version: number
  image: string
  penSize: number
  createdAt: string
  updatedAt: string
  isActive: boolean
}

export type VerifiedSignaturePayload = {
  id: string
  publicId: string
  version: number
  isActive: boolean
  revokedAt: string | null
  createdAt: string
  updatedAt: string
  imageUrl: string
  signerName: string
  signerNip: string | null
  signerRole: string
  userStatus: string
  institutionName: string
  applicationName: string
}

export type SignatureListResponseDTO = {
  signerName: string
  signerSubtitle: string
  versions: SignatureVersionDTO[]
  activeVersion: SignatureVersionDTO | null
}

type UserSignatureRecord = {
  id: string
  publicId: string
  userId: string
  version: number
  imageUrl: string
  penSize: number
  isActive: boolean
  revokedAt?: Date | null
  createdAt: Date
  updatedAt: Date
}

function getUserSignatureDelegate() {
  const client = prisma as unknown as {
    userSignature?: {
      findMany?: (args: Record<string, unknown>) => Promise<UserSignatureRecord[]>
      findFirst?: (args: Record<string, unknown>) => Promise<UserSignatureRecord | null>
      create?: (args: { data: Record<string, unknown> }) => Promise<UserSignatureRecord>
      update?: (args: {
        where: { id: string }
        data: Record<string, unknown>
      }) => Promise<UserSignatureRecord>
      updateMany?: (args: Record<string, unknown>) => Promise<unknown>
      delete?: (args: { where: { id: string } }) => Promise<UserSignatureRecord>
    }
  }

  return client.userSignature
}

function formatDateId(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date)
}

function toDTO(row: UserSignatureRecord): SignatureVersionDTO {
  return {
    id: row.id,
    publicId: row.publicId,
    version: row.version,
    image: row.imageUrl,
    penSize: row.penSize,
    createdAt: formatDateId(row.createdAt),
    updatedAt: formatDateId(row.updatedAt),
    isActive: Boolean(row.isActive)
  }
}

async function savePngDataUrlToDisk(userId: string, dataUrl: string): Promise<string> {
  const match = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl)

  if (!match?.[1]) {
    throw new SignatureError('Format data gambar PNG tidak valid.', 400)
  }

  const buffer = Buffer.from(match[1], 'base64')

  if (buffer.length === 0 || buffer.length > 3 * 1024 * 1024) {
    throw new SignatureError('Ukuran gambar tanda tangan maksimal 3 MB.', 400)
  }

  const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'signatures', userId)

  await mkdir(uploadDir, { recursive: true })

  const fileName = `ttd-${Date.now()}-${randomUUID().slice(0, 8)}.png`
  const fullPath = path.join(uploadDir, fileName)

  await writeFile(fullPath, buffer)

  return `/uploads/signatures/${userId}/${fileName}`
}

async function removeLocalSignatureFile(imageUrl: string): Promise<void> {
  if (!imageUrl.startsWith('/uploads/signatures/')) return

  const relativePath = imageUrl.replace(/^\/+/, '')
  const fullPath = path.join(process.cwd(), relativePath)

  await unlink(fullPath).catch(() => null)
}

async function resolveSignatureHrefByUserId(userId: string): Promise<{
  defaultHref: string
  hrefByPanel: Partial<Record<PanelKey, string>>
}> {
  const hrefByPanel: Partial<Record<PanelKey, string>> = {
    admin: '/admin/account-settings?tab=signature',
    employee: '/employee/account-settings?tab=signature',
    participants: '/participants/account-settings?tab=signature'
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      roles: {
        select: {
          role: {
            select: { name: true, isActive: true }
          }
        }
      }
    }
  })

  const roleNames = (user?.roles ?? [])
    .filter(ur => ur.role?.isActive)
    .map(ur => String(ur.role.name).toUpperCase())

  if (roleNames.includes('ADMIN') || roleNames.includes('SUPER_ADMIN')) {
    return { defaultHref: hrefByPanel.admin!, hrefByPanel }
  }
  if (roleNames.includes('PEGAWAI') || roleNames.includes('EMPLOYEE') || roleNames.includes('STAFF')) {
    return { defaultHref: hrefByPanel.employee!, hrefByPanel }
  }

  return { defaultHref: hrefByPanel.participants!, hrefByPanel }
}

export async function requireAuthenticatedSignatureUserId(): Promise<string> {
  const userId = await getAuthenticatedUserId()

  if (!userId) {
    throw new SignatureError('Sesi tidak valid. Silakan login kembali.', 401)
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, isActive: true }
  })

  if (!user || !user.isActive) {
    throw new SignatureError('Akun tidak aktif atau tidak ditemukan.', 403)
  }

  return user.id
}

export class SignatureService {
  static async listUserVersions(userId: string): Promise<SignatureListResponseDTO> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        fullName: true,
        email: true,
        roles: {
          include: {
            role: { select: { name: true, panel: true } }
          }
        }
      }
    })

    const isAdmin = user?.roles?.some(r => r.role.panel === 'ADMIN' || r.role.name === 'ADMIN')
    const signerName = user?.fullName?.trim() || 'Pengguna DISKOP'
    const signerSubtitle = isAdmin
      ? 'Administrator · Pemerintah Kota Banjarbaru'
      : user?.email || 'Peserta · Pemerintah Kota Banjarbaru'

    try {
      const delegate = getUserSignatureDelegate()

      if (!delegate?.findMany) {
        return { signerName, signerSubtitle, versions: [], activeVersion: null }
      }

      const rows = await delegate.findMany({
        where: { userId },
        orderBy: { version: 'asc' }
      })

      const versions = rows.map(toDTO)
      const activeVersion = versions.find(v => v.isActive) ?? versions[versions.length - 1] ?? null

      return { signerName, signerSubtitle, versions, activeVersion }
    } catch (error) {
      console.error('SignatureService.listUserVersions error:', error)

      return { signerName, signerSubtitle, versions: [], activeVersion: null }
    }
  }

  static async getActiveSignatureByUserId(userId: string): Promise<SignatureVersionDTO | null> {
    const delegate = getUserSignatureDelegate()

    if (!delegate?.findFirst) return null

    const active = await delegate.findFirst({
      where: { userId, isActive: true },
      orderBy: { version: 'desc' }
    })

    if (active) return toDTO(active)

    const latest = await delegate.findFirst({
      where: { userId },
      orderBy: { version: 'desc' }
    })

    return latest ? toDTO(latest) : null
  }

  static async createVersion(
    userId: string,
    input: CreateSignatureInput,
    meta: RequestMeta = {}
  ): Promise<SignatureListResponseDTO> {
    const delegate = getUserSignatureDelegate()

    if (!delegate?.findMany || !delegate?.create || !delegate?.updateMany) {
      throw new SignatureError(
        'Model database UserSignature belum siap. Jalankan migrasi dan prisma generate terlebih dahulu.',
        500
      )
    }

    const imageUrl = input.image.startsWith('data:image/png;base64,')
      ? await savePngDataUrlToDisk(userId, input.image)
      : input.image.trim()

    let createdVersionNumber = 1
    let createdSignatureId = ''

    await prisma.$transaction(async tx => {
      const txClient = tx as unknown as {
        userSignature: {
          findMany: (args: Record<string, unknown>) => Promise<UserSignatureRecord[]>
          updateMany: (args: Record<string, unknown>) => Promise<unknown>
          create: (args: { data: Record<string, unknown> }) => Promise<UserSignatureRecord>
        }
      }

      const existingRows = await txClient.userSignature.findMany({
        where: { userId },
        select: { version: true }
      })

      const maxVersion = existingRows.reduce((max, r) => Math.max(max, r.version), 0)
      const nextVersion = maxVersion + 1

      await txClient.userSignature.updateMany({
        where: { userId, isActive: true },
        data: { isActive: false }
      })

      const created = await txClient.userSignature.create({
        data: {
          userId,
          version: nextVersion,
          imageUrl,
          penSize: input.penSize,
          isActive: true
        }
      })

      createdVersionNumber = created.version
      createdSignatureId = created.id

      await tx.activityLog.create({
        data: {
          userId,
          action: 'USER_SIGNATURE_CREATED',
          module: 'ACCOUNT_SIGNATURE',
          description: `Menyimpan tanda tangan digital versi ${created.version} sebagai versi aktif`,
          metadata: {
            signatureId: created.id,
            version: created.version
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null
        }
      })
    })

    const { defaultHref, hrefByPanel } = await resolveSignatureHrefByUserId(userId)

    void NotificationService.create({
      scope: 'USER',
      userId,
      category: 'SIGNATURE_CREATED',
      title: `Tanda Tangan Digital v${createdVersionNumber} Disimpan`,
      subtitle: `Versi ${createdVersionNumber} telah dibuat dan ditetapkan sebagai tanda tangan aktif akun Anda.`,
      href: defaultHref,
      hrefByPanel,
      avatarIcon: 'tabler-signature',
      avatarColor: 'success',
      metadata: {
        signatureId: createdSignatureId,
        version: createdVersionNumber
      }
    }).catch(err => console.error('[SIGNATURE_CREATE_NOTIF_ERROR]:', err))

    return this.listUserVersions(userId)
  }

  static async activateVersion(
    userId: string,
    signatureId: string,
    meta: RequestMeta = {}
  ): Promise<SignatureListResponseDTO> {
    const delegate = getUserSignatureDelegate()

    if (!delegate?.findFirst || !delegate?.update || !delegate?.updateMany) {
      throw new SignatureError('Model database UserSignature belum siap.', 500)
    }

    const target = await delegate.findFirst({
      where: { id: signatureId, userId }
    })

    if (!target) {
      throw new SignatureError('Versi tanda tangan tidak ditemukan.', 404)
    }

    await prisma.$transaction(async tx => {
      const txClient = tx as unknown as {
        userSignature: {
          updateMany: (args: Record<string, unknown>) => Promise<unknown>
          update: (args: {
            where: { id: string }
            data: Record<string, unknown>
          }) => Promise<UserSignatureRecord>
        }
      }

      await txClient.userSignature.updateMany({
        where: { userId, isActive: true },
        data: { isActive: false }
      })

      await txClient.userSignature.update({
        where: { id: target.id },
        data: { isActive: true }
      })

      await tx.activityLog.create({
        data: {
          userId,
          action: 'USER_SIGNATURE_ACTIVATED',
          module: 'ACCOUNT_SIGNATURE',
          description: `Mengaktifkan tanda tangan digital versi ${target.version}`,
          metadata: {
            signatureId: target.id,
            version: target.version
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null
        }
      })
    })

    const { defaultHref, hrefByPanel } = await resolveSignatureHrefByUserId(userId)

    void NotificationService.create({
      scope: 'USER',
      userId,
      category: 'SIGNATURE_ACTIVATED',
      title: `Tanda Tangan Digital v${target.version} Diaktifkan`,
      subtitle: `Versi ${target.version} kini digunakan sebagai tanda tangan aktif pada akun Anda.`,
      href: defaultHref,
      hrefByPanel,
      avatarIcon: 'tabler-signature',
      avatarColor: 'info',
      metadata: {
        signatureId: target.id,
        version: target.version
      }
    }).catch(err => console.error('[SIGNATURE_ACTIVATE_NOTIF_ERROR]:', err))

    return this.listUserVersions(userId)
  }

  static async deleteVersion(
    userId: string,
    signatureId: string,
    meta: RequestMeta = {}
  ): Promise<SignatureListResponseDTO> {
    const delegate = getUserSignatureDelegate()

    if (!delegate?.findFirst || !delegate?.delete || !delegate?.update) {
      throw new SignatureError('Model database UserSignature belum siap.', 500)
    }

    const target = await delegate.findFirst({
      where: { id: signatureId, userId }
    })

    if (!target) {
      throw new SignatureError('Versi tanda tangan tidak ditemukan.', 404)
    }

    let fallbackActiveVersion: number | null = null

    await prisma.$transaction(async tx => {
      const txClient = tx as unknown as {
        userSignature: {
          delete: (args: { where: { id: string } }) => Promise<UserSignatureRecord>
          findFirst: (args: Record<string, unknown>) => Promise<UserSignatureRecord | null>
          update: (args: {
            where: { id: string }
            data: Record<string, unknown>
          }) => Promise<UserSignatureRecord>
        }
      }

      await txClient.userSignature.delete({
        where: { id: target.id }
      })

      if (target.isActive) {
        const nextActive = await txClient.userSignature.findFirst({
          where: { userId },
          orderBy: { version: 'desc' }
        })

        if (nextActive) {
          fallbackActiveVersion = nextActive.version
          await txClient.userSignature.update({
            where: { id: nextActive.id },
            data: { isActive: true }
          })
        }
      }

      await tx.activityLog.create({
        data: {
          userId,
          action: 'USER_SIGNATURE_DELETED',
          module: 'ACCOUNT_SIGNATURE',
          description: `Menghapus tanda tangan digital versi ${target.version}`,
          metadata: {
            signatureId: target.id,
            version: target.version
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null
        }
      })
    })

    await removeLocalSignatureFile(target.imageUrl)

    const { defaultHref, hrefByPanel } = await resolveSignatureHrefByUserId(userId)
    const subtitle =
      target.isActive && fallbackActiveVersion !== null
        ? `Versi ${target.version} dihapus. Versi ${fallbackActiveVersion} otomatis dijadikan tanda tangan aktif.`
        : target.isActive
          ? `Versi ${target.version} dihapus dan tidak ada tanda tangan aktif tersisa.`
          : `Versi ${target.version} berhasil dihapus dari riwayat tanda tangan Anda.`

    void NotificationService.create({
      scope: 'USER',
      userId,
      category: 'SIGNATURE_DELETED',
      title: `Tanda Tangan Digital v${target.version} Dihapus`,
      subtitle,
      href: defaultHref,
      hrefByPanel,
      avatarIcon: 'tabler-trash',
      avatarColor: 'warning',
      metadata: {
        signatureId: target.id,
        version: target.version,
        fallbackActiveVersion
      }
    }).catch(err => console.error('[SIGNATURE_DELETE_NOTIF_ERROR]:', err))

    return this.listUserVersions(userId)
  }

  static async verifyByCode(rawCode: string): Promise<VerifiedSignaturePayload | null> {
    const clean = decodeURIComponent(String(rawCode ?? '')).trim()
    if (!clean) return null

    const [record, setting] = await Promise.all([
      prisma.userSignature.findFirst({
        where: {
          OR: [{ publicId: clean }, { id: clean }]
        },
        include: {
          user: {
            select: {
              fullName: true,
              nip: true,
              status: true,
              roles: {
                where: { role: { isActive: true } },
                include: {
                  role: {
                    select: { name: true, displayName: true }
                  }
                }
              }
            }
          }
        }
      }),
      prisma.systemGeneralSetting.findUnique({
        where: { key: 'DEFAULT' }
      })
    ])

    if (!record) return null

    const primaryRole =
      record.user.roles?.[0]?.role?.displayName ||
      record.user.roles?.[0]?.role?.name ||
      'Pengguna Terdaftar'

    return {
      id: record.id,
      publicId: record.publicId,
      version: record.version,
      isActive: Boolean(record.isActive),
      revokedAt: record.revokedAt ? record.revokedAt.toISOString() : null,
      createdAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
      imageUrl: record.imageUrl,
      signerName: record.user.fullName,
      signerNip: record.user.nip ?? null,
      signerRole: primaryRole,
      userStatus: String(record.user.status),
      institutionName: setting?.institutionName || 'DINAS KOPERASI DAN UMKM',
      applicationName: setting?.applicationName || 'PEMERINTAH KOTA BANJARBARU'
    }
  }
}
