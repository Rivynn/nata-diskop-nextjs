import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'

import { Prisma } from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'
import { NotificationService, type PanelKey } from '@/services/notification.service'
import type { UpdateProfileInput } from '@/validations/profile.schema'
import type { RequestMeta } from '@/services/auth.service'

const MAX_AVATAR_BYTES = 3 * 1024 * 1024

type ProfileUpdatePayload = UpdateProfileInput & {
  nip?: string | null
}

export class ProfileError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400
  ) {
    super(message)
  }
}

async function persistAvatar(
  avatar: string | null | undefined,
  userId: string
): Promise<string | undefined> {
  if (!avatar) return undefined

  // Jika sudah berupa URL/path yang ada (bukan data URL baru), kembalikan langsung
  if (!avatar.startsWith('data:image/')) {
    return avatar
  }

  const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(avatar)

  if (!match) {
    throw new ProfileError('Format gambar avatar tidak didukung.', 400)
  }

  const ext = match[1] === 'jpg' ? 'jpeg' : match[1]
  const base64Data = match[2]
  const buffer = Buffer.from(base64Data, 'base64')

  if (buffer.byteLength === 0 || buffer.byteLength > MAX_AVATAR_BYTES) {
    throw new ProfileError('Ukuran foto profil maksimal 3 MB.', 400)
  }

  const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'avatars')

  await fs.mkdir(uploadDir, { recursive: true })

  const fileName = `${userId}-${crypto.randomBytes(8).toString('hex')}.${ext}`
  const filePath = path.join(uploadDir, fileName)

  await fs.writeFile(filePath, buffer)

  return `/uploads/avatars/${fileName}`
}

function resolveNik(user: Record<string, unknown>): string {
  const profile = (user.profile ?? {}) as Record<string, unknown>
  const participantProfile = (user.participantProfile ?? {}) as Record<string, unknown>
  const employee = (user.employee ?? {}) as Record<string, unknown>

  const candidate =
    (typeof profile.nik === 'string' && profile.nik.trim()) ||
    (typeof participantProfile.nik === 'string' && participantProfile.nik.trim()) ||
    (typeof employee.nik === 'string' && employee.nik.trim()) ||
    ''

  return candidate
}

function normalizeNip(nip: string | null | undefined): string | null | undefined {
  if (nip === undefined) return undefined
  if (nip === null) return null

  const trimmed = nip.trim()

  return trimmed ? trimmed : null
}

function resolveProfileHrefByRoles(roleNames: string[]): {
  defaultHref: string
  hrefByPanel: Partial<Record<PanelKey, string>>
} {
  const hrefByPanel: Partial<Record<PanelKey, string>> = {
    admin: '/admin/account-settings?tab=account',
    employee: '/employee/account-settings?tab=account',
    participants: '/participants/account-settings?tab=account'
  }

  const upper = roleNames.map(r => r.toUpperCase())

  if (upper.includes('ADMIN') || upper.includes('SUPER_ADMIN')) {
    return { defaultHref: hrefByPanel.admin!, hrefByPanel }
  }

  if (upper.includes('PEGAWAI') || upper.includes('EMPLOYEE') || upper.includes('STAFF')) {
    return { defaultHref: hrefByPanel.employee!, hrefByPanel }
  }

  return { defaultHref: hrefByPanel.participants!, hrefByPanel }
}

export class ProfileService {
  static async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        googleId: true,
        username: true,
        nip: true,
        fullName: true,
        isActive: true,
        roles: {
          include: {
            role: {
              select: { name: true, displayName: true, panel: true, homePath: true }
            }
          }
        },
        profile: true,
        participantProfile: true,
        employee: true,
        trainerProfile: true,
        vendorProfile: true
      }
    })

    if (!user) {
      throw new ProfileError('Pengguna tidak ditemukan.', 404)
    }

    const nikValue = resolveNik(user as unknown as Record<string, unknown>)

    return {
      id: user.id,
      fullName: user.fullName,
      username: user.username ?? '',
      email: user.email,
      googleConnected: Boolean(user.googleId),
      nip: user.nip ?? user.employee?.nip ?? '',
      nik: nikValue,
      phoneNumber: user.profile?.phone ?? user.employee?.phone ?? '',
      birthPlace: user.profile?.birthPlace ?? (user.employee?.birthPlace ?? ''),
      birthDate: user.profile?.birthDate
        ? user.profile.birthDate.toISOString()
        : user.employee?.birthDate
          ? user.employee.birthDate.toISOString()
          : null,
      gender: user.profile?.gender ?? (user.employee?.gender ?? ''),
      provinceCode: user.profile?.provinceCode ?? '',
      provinceName: user.profile?.provinceName ?? '',
      regencyCode: user.profile?.regencyCode ?? '',
      regencyName: user.profile?.regencyName ?? '',
      districtCode: user.profile?.districtCode ?? '',
      districtName: user.profile?.districtName ?? '',
      villageCode: user.profile?.villageCode ?? '',
      villageName: user.profile?.villageName ?? '',
      address: user.profile?.address ?? user.employee?.address ?? '',
      postalCode: user.profile?.postalCode ?? '',
      avatarUrl: user.profile?.avatarUrl ?? user.employee?.avatarUrl ?? null,
      education: user.participantProfile?.education ?? user.employee?.education ?? '',
      institution: user.participantProfile?.institution ?? user.employee?.institution ?? '',
      graduationYear: user.participantProfile?.graduationYear ?? '',
      roles: user.roles.map(r => r.role)
    }
  }

  static async updateProfile(userId: string, input: ProfileUpdatePayload, meta: RequestMeta = {}) {
    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        googleId: true,
        fullName: true,
        employee: {
          select: { id: true }
        },
        roles: {
          select: {
            role: {
              select: { name: true, isActive: true }
            }
          }
        }
      }
    })

    if (!existingUser) {
      throw new ProfileError('Pengguna tidak ditemukan.', 404)
    }

    const emailNormalized = input.email.trim().toLowerCase()
    const isEmailChanged = existingUser.email?.trim().toLowerCase() !== emailNormalized
    const shouldDisconnectGoogle = isEmailChanged && Boolean(existingUser.googleId)
    const normalizedNip = normalizeNip(input.nip)

    const avatarUrl = await persistAvatar(input.avatar, userId)

    const parsedBirthDate = input.birthDate
      ? input.birthDate instanceof Date
        ? input.birthDate
        : new Date(input.birthDate)
      : null

    try {
      await prisma.$transaction(async tx => {
        await tx.user.update({
          where: { id: userId },
          data: {
            fullName: input.fullName,
            email: emailNormalized,
            ...(normalizedNip !== undefined ? { nip: normalizedNip } : {}),
            ...(shouldDisconnectGoogle ? { googleId: null } : {})
          }
        })

        await tx.profile.upsert({
          where: { userId },
          create: {
            userId,
            phone: input.phoneNumber,
            birthPlace: input.birthPlace,
            birthDate: parsedBirthDate,
            gender: input.gender,
            provinceCode: input.provinceCode,
            provinceName: input.provinceName ?? null,
            regencyCode: input.regencyCode,
            regencyName: input.regencyName ?? null,
            districtCode: input.districtCode,
            districtName: input.districtName ?? null,
            villageCode: input.villageCode,
            villageName: input.villageName ?? null,
            address: input.address,
            postalCode: input.postalCode,
            ...(avatarUrl ? { avatarUrl } : {})
          },
          update: {
            phone: input.phoneNumber,
            birthPlace: input.birthPlace,
            birthDate: parsedBirthDate,
            gender: input.gender,
            provinceCode: input.provinceCode,
            provinceName: input.provinceName ?? null,
            regencyCode: input.regencyCode,
            regencyName: input.regencyName ?? null,
            districtCode: input.districtCode,
            districtName: input.districtName ?? null,
            villageCode: input.villageCode,
            villageName: input.villageName ?? null,
            address: input.address,
            postalCode: input.postalCode,
            ...(avatarUrl ? { avatarUrl } : {})
          }
        })

        if (existingUser.employee) {
          await tx.employee.update({
            where: { userId },
            data: {
              fullName: input.fullName,
              email: emailNormalized,
              ...(normalizedNip !== undefined ? { nip: normalizedNip } : {}),
              ...(input.phoneNumber !== undefined ? { phone: input.phoneNumber ?? null } : {}),
              ...(input.address !== undefined ? { address: input.address ?? null } : {}),
              ...(avatarUrl ? { avatarUrl } : {}),
              ...(input.education !== undefined ? { education: input.education ?? null } : {}),
              ...(input.institution !== undefined ? { institution: input.institution ?? null } : {}),
              updatedById: userId
            }
          })
        }

        if (
          input.education !== undefined ||
          input.institution !== undefined ||
          input.graduationYear !== undefined
        ) {
          await tx.participantProfile.upsert({
            where: { userId },
            create: {
              userId,
              education: input.education ?? null,
              institution: input.institution ?? null,
              graduationYear: input.graduationYear ?? null
            },
            update: {
              ...(input.education !== undefined ? { education: input.education ?? null } : {}),
              ...(input.institution !== undefined ? { institution: input.institution ?? null } : {}),
              ...(input.graduationYear !== undefined
                ? { graduationYear: input.graduationYear ?? null }
                : {})
            }
          })
        }

        await tx.activityLog.create({
          data: {
            userId,
            action: 'PROFILE_UPDATED',
            module: 'PROFILE',
            description: shouldDisconnectGoogle
              ? `${input.fullName} memperbarui data profil dan mengganti email (Google ID otomatis terputus)`
              : `${input.fullName} memperbarui data profil`,
            metadata: {
              updatedFields: [
                'fullName',
                'email',
                ...(normalizedNip !== undefined ? ['nip'] : []),
                'phoneNumber',
                'birthPlace',
                'birthDate',
                'gender',
                'region',
                'address',
                'postalCode',
                'education',
                ...(avatarUrl ? ['avatarUrl'] : []),
                ...(shouldDisconnectGoogle ? ['googleId'] : [])
              ],
              ...(shouldDisconnectGoogle
                ? {
                  previousEmail: existingUser.email,
                  newEmail: emailNormalized,
                  googleDisconnected: true
                }
                : {})
            },
            ipAddress: meta.ipAddress ?? null,
            userAgent: meta.userAgent ?? null
          }
        })
      })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const target = Array.isArray(error.meta?.target)
          ? error.meta.target.join(',')
          : String(error.meta?.target ?? '')

        if (target.includes('nip')) {
          throw new ProfileError('NIP sudah digunakan oleh akun lain.', 409)
        }

        throw new ProfileError('Email sudah digunakan oleh akun lain.', 409)
      }

      throw error
    }

    // Kirim notifikasi ke user hanya untuk perubahan penting (ganti email / putus Google / ganti avatar)
    if (isEmailChanged || avatarUrl) {
      const roleNames = existingUser.roles
        .filter(ur => ur.role?.isActive)
        .map(ur => String(ur.role.name).toUpperCase())

      const { defaultHref, hrefByPanel } = resolveProfileHrefByRoles(roleNames)

      const title = shouldDisconnectGoogle
        ? 'Email Diubah & Koneksi Google Terputus'
        : isEmailChanged
          ? 'Alamat Email Akun Diperbarui'
          : 'Foto Profil Diperbarui'

      const subtitle = shouldDisconnectGoogle
        ? `Email diganti menjadi ${emailNormalized}. Koneksi akun Google otomatis diputus demi keamanan.`
        : isEmailChanged
          ? `Alamat email akun Anda kini telah diperbarui menjadi ${emailNormalized}.`
          : 'Foto profil akun Anda berhasil diperbarui.'

      void NotificationService.create({
        scope: 'USER',
        userId,
        category: 'PROFILE_UPDATED',
        title,
        subtitle,
        href: defaultHref,
        hrefByPanel,
        avatarIcon: shouldDisconnectGoogle ? 'tabler-shield-exclamation' : 'tabler-user-check',
        avatarColor: shouldDisconnectGoogle ? 'warning' : 'info',
        metadata: {
          emailChanged: isEmailChanged,
          googleDisconnected: shouldDisconnectGoogle,
          avatarUpdated: Boolean(avatarUrl),
          ...(isEmailChanged
            ? { previousEmail: existingUser.email, newEmail: emailNormalized }
            : {})
        }
      }).catch(err => console.error('[PROFILE_UPDATE_NOTIF_ERROR]:', err))
    }

    return this.getProfile(userId)
  }
}
