import crypto from 'node:crypto'

import {
  ParticipantVerificationStatus,
  UserStatus
} from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'

export type ParticipantRegisterInput = {
  account?: {
    username?: string
    email?: string
    phone?: string
    password?: string
    passwordConfirmation?: string
  }
  personal?: {
    nik?: string
    fullName?: string
    birthPlace?: string
    birthDate?: string | Date | null
    gender?: string
  }
  profile?: {
    provinceCode?: string
    regencyCode?: string
    districtCode?: string
    villageCode?: string
    fullAddress?: string
    postalCode?: string
    education?: string
    institution?: string
    major?: string
    graduationYear?: string
    employmentStatus?: string
    companyName?: string
    position?: string
    businessName?: string
    businessField?: string
  }
  purpose?: {
    interest?: string
    purpose?: string
    motivation?: string
  }
}

export type ServiceActionResult<T = unknown> = {
  ok: boolean
  status: number
  message: string
  data?: T
  fieldErrors?: Record<string, string>
  redirectTo?: string
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')

  return `${salt}:${derived}`
}

function generateParticipantCode(): string {
  const year = new Date().getFullYear()
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase()

  return `PST-${year}-${randomPart}`
}

export class ParticipantRegisterService {
  static async checkUsernameAvailability(rawUsername: string): Promise<{
    ok: boolean
    status: number
    available: boolean
    message: string
  }> {
    const clean = rawUsername.trim().toLowerCase()

    if (!clean || clean.length < 4 || !/^[a-z0-9._]+$/.test(clean)) {
      return {
        ok: false,
        status: 400,
        available: false,
        message:
          'Username harus minimal 4 karakter dan hanya boleh berisi huruf kecil, angka, titik, atau underscore.'
      }
    }

    const existing = await prisma.user.findFirst({
      where: {
        username: clean,
        deletedAt: null
      },
      select: { id: true }
    })

    if (existing) {
      return {
        ok: true,
        status: 200,
        available: false,
        message: 'Username sudah digunakan. Silakan pilih username lain.'
      }
    }

    return {
      ok: true,
      status: 200,
      available: true,
      message: 'Username tersedia'
    }
  }

  static async registerParticipant(
    input: ParticipantRegisterInput
  ): Promise<ServiceActionResult> {
    const username = String(input?.account?.username ?? '').trim().toLowerCase()
    const email = String(input?.account?.email ?? '').trim().toLowerCase()
    const rawPhone = String(input?.account?.phone ?? '').replace(/\D/g, '')
    const password = String(input?.account?.password ?? '')
    const passwordConfirmation = String(input?.account?.passwordConfirmation ?? '')

    const nik = String(input?.personal?.nik ?? '').replace(/\D/g, '')
    const fullName = String(input?.personal?.fullName ?? '').trim()
    const birthPlace = String(input?.personal?.birthPlace ?? '').trim()
    const birthDateRaw = input?.personal?.birthDate
    const gender = String(input?.personal?.gender ?? '').trim()

    const fieldErrors: Record<string, string> = {}

    if (!username || username.length < 4 || !/^[a-z0-9._]+$/.test(username)) {
      fieldErrors.username = 'Username tidak valid.'
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      fieldErrors.email = 'Format email tidak valid.'
    }

    if (!/^8\d{9,11}$/.test(rawPhone)) {
      fieldErrors.phone = 'Nomor HP tidak valid.'
    }

    if (!password || password.length < 8) {
      fieldErrors.password = 'Password minimal 8 karakter.'
    }

    if (password !== passwordConfirmation) {
      fieldErrors.confirmPassword = 'Konfirmasi password tidak sama.'
    }

    if (!/^\d{16}$/.test(nik)) {
      fieldErrors.nik = 'NIK harus 16 digit angka.'
    }

    if (!fullName) {
      fieldErrors.fullName = 'Nama lengkap wajib diisi.'
    }

    if (!birthPlace) {
      fieldErrors.birthPlace = 'Tempat lahir wajib diisi.'
    }

    if (!gender) {
      fieldErrors.gender = 'Jenis kelamin wajib dipilih.'
    }

    if (!String(input?.purpose?.interest ?? '').trim()) {
      fieldErrors.interest = 'Bidang yang diminati wajib dipilih.'
    }

    if (!String(input?.purpose?.purpose ?? '').trim()) {
      fieldErrors.purpose = 'Tujuan mengikuti pelatihan wajib dipilih.'
    }

    if (String(input?.purpose?.motivation ?? '').trim().length < 20) {
      fieldErrors.motivation = 'Motivasi minimal 20 karakter.'
    }

    if (Object.keys(fieldErrors).length > 0) {
      return {
        ok: false,
        status: 400,
        message: 'Periksa kembali data pendaftaran Anda.',
        fieldErrors
      }
    }

    const existingUser = await prisma.user.findFirst({
      where: {
        deletedAt: null,
        OR: [{ username }, { email }]
      },
      select: { id: true, username: true, email: true }
    })

    if (existingUser) {
      if (existingUser.username?.toLowerCase() === username) {
        fieldErrors.username = 'Username sudah digunakan.'
      }

      if (existingUser.email?.toLowerCase() === email) {
        fieldErrors.email = 'Email sudah terdaftar.'
      }

      return {
        ok: false,
        status: 409,
        message: 'Username atau email sudah digunakan.',
        fieldErrors
      }
    }

    const existingNik = await prisma.profile.findFirst({
      where: { nik },
      select: { id: true }
    })

    if (existingNik) {
      return {
        ok: false,
        status: 409,
        message: 'NIK sudah terdaftar pada akun lain.',
        fieldErrors: {
          nik: 'NIK sudah terdaftar.'
        }
      }
    }

    const normalizedPhone = `0${rawPhone}`
    const parsedBirthDate = birthDateRaw ? new Date(String(birthDateRaw)) : null

    const validBirthDate =
      parsedBirthDate && !Number.isNaN(parsedBirthDate.getTime())
        ? parsedBirthDate
        : null

    const createdUser = await prisma.$transaction(async tx => {
      const participantRole = await tx.role.findFirst({
        where: {
          name: { in: ['PARTICIPANT', 'PESERTA', 'participant', 'peserta'] },
          isActive: true,
          deletedAt: null
        },
        select: { id: true }
      })

      const user = await tx.user.create({
        data: {
          username,
          email,
          fullName,
          passwordHash: hashPassword(password),
          passwordChangedAt: new Date(),
          status: UserStatus.ACTIVE,
          ...(participantRole
            ? {
              roles: {
                create: {
                  roleId: participantRole.id
                }
              }
            }
            : {})
        },
        select: {
          id: true,
          publicId: true,
          username: true,
          email: true,
          fullName: true
        }
      })

      await tx.profile.create({
        data: {
          userId: user.id,
          nik,
          phone: normalizedPhone,
          birthPlace,
          birthDate: validBirthDate,
          gender,
          provinceCode: input.profile?.provinceCode || null,
          regencyCode: input.profile?.regencyCode || null,
          districtCode: input.profile?.districtCode || null,
          villageCode: input.profile?.villageCode || null,
          address: input.profile?.fullAddress?.trim() || null,
          postalCode: input.profile?.postalCode?.trim() || null
        }
      })

      const participantProfile = await tx.participantProfile.create({
        data: {
          userId: user.id,
          participantCode: generateParticipantCode(),
          education: input.profile?.education || null,
          institution: input.profile?.institution?.trim() || null,
          major: input.profile?.major?.trim() || null,
          graduationYear: input.profile?.graduationYear?.trim() || null,
          occupation: input.profile?.employmentStatus || null,
          companyName: input.profile?.companyName?.trim() || null,
          position: input.profile?.position?.trim() || null,
          businessName: input.profile?.businessName?.trim() || null,
          businessField: input.profile?.businessField?.trim() || null,
          interest: input.purpose?.interest || null,
          purpose: input.purpose?.purpose || null,
          motivation: input.purpose?.motivation?.trim() || null,
          verificationStatus: ParticipantVerificationStatus.PENDING
        },
        select: {
          participantCode: true,
          verificationStatus: true
        }
      })

      return {
        ...user,
        participantCode: participantProfile.participantCode,
        verificationStatus: participantProfile.verificationStatus
      }
    })

    return {
      ok: true,
      status: 201,
      message: 'Registrasi peserta berhasil! Silakan masuk dengan akun Anda.',
      redirectTo: '/auth/login',
      data: createdUser
    }
  }
}
