import { NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'

function formatIndoDate(value: Date | string | null | undefined): string {
  if (!value) return '-'

  const date = value instanceof Date ? value : new Date(value)

  if (Number.isNaN(date.getTime())) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date)
}

function formatJoinedFullDate(value: Date | string | null | undefined): string {
  if (!value) return 'Bergabung'

  const date = value instanceof Date ? value : new Date(value)

  if (Number.isNaN(date.getTime())) return 'Bergabung'

  const formatted = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date)

  return `Bergabung ${formatted}`
}

function maskNikValue(nik: string | null | undefined): string {
  if (!nik) return '-'
  const digitsOrText = nik.replace(/\D/g, '') || nik.trim()

  if (!digitsOrText) return '-'
  if (digitsOrText.length <= 6) return `${digitsOrText.slice(0, 2)}••••`
  if (digitsOrText.length <= 8) return `${digitsOrText.slice(0, 3)}••••${digitsOrText.slice(-2)}`

  return `${digitsOrText.slice(0, 4)} •••••••• ${digitsOrText.slice(-4)}`
}

function formatGenderLabel(gender: string | null | undefined): string {
  if (!gender) return '-'
  const lower = gender.trim().toLowerCase()

  if (lower === 'male' || lower === 'laki-laki' || lower === 'l') return 'Laki-laki'
  if (lower === 'female' || lower === 'perempuan' || lower === 'p') return 'Perempuan'

  return gender
}

function formatPhoneDisplay(phone: string | null | undefined): string {
  if (!phone) return '-'
  const digits = phone.replace(/\D/g, '')

  if (!digits) return phone
  const normalized = digits.startsWith('62')
    ? digits.slice(2)
    : digits.startsWith('0')
      ? digits.slice(1)
      : digits

  return `+62 ${normalized}`
}

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId()

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Sesi tidak valid.' },
        { status: 401 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        participantProfile: true,
        employee: true,
        trainerProfile: true,
        vendorProfile: true,
        roles: {
          include: {
            role: true
          }
        }
      }
    })

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Pengguna tidak ditemukan.' },
        { status: 404 }
      )
    }

    const primaryRoleRecord =
      user.roles?.find(r => r.role.panel === 'ADMIN')?.role ||
      user.roles?.[0]?.role ||
      null

    const roleName = primaryRoleRecord?.name || 'Pengguna'
    const roleLabel =
      roleName.toUpperCase() === 'ADMIN' || roleName.toUpperCase() === 'SUPER_ADMIN'
        ? primaryRoleRecord?.displayName || 'Administrator'
        : primaryRoleRecord?.displayName || roleName

    const rawProfileRecord = (user.profile ?? {}) as unknown as Record<string, unknown>
    const rawParticipantRecord = (user.participantProfile ?? {}) as unknown as Record<string, unknown>
    const rawEmployeeRecord = (user.employee ?? {}) as unknown as Record<string, unknown>

    const rawNik =
      (typeof rawProfileRecord.nik === 'string' && rawProfileRecord.nik.trim()) ||
      (typeof rawParticipantRecord.nik === 'string' && rawParticipantRecord.nik.trim()) ||
      (typeof rawEmployeeRecord.nik === 'string' && rawEmployeeRecord.nik.trim()) ||
      null

    const rawAvatar = user.profile?.avatarUrl?.trim() || user.employee?.avatarUrl?.trim() || null
    const stamp = (user.profile?.updatedAt ?? user.employee?.updatedAt ?? user.updatedAt).getTime()
    const avatarUrl = rawAvatar
      ? rawAvatar.startsWith('data:') || rawAvatar.startsWith('http')
        ? rawAvatar
        : `${rawAvatar}${rawAvatar.includes('?') ? '&' : '?'}v=${stamp}`
      : null

    const locationParts = [
      user.profile?.regencyName,
      user.profile?.provinceName
    ].filter(Boolean)

    const location =
      locationParts.length > 0 ? locationParts.join(', ') : 'Banjarbaru, Kalimantan Selatan'

    let employmentStatus = 'Pengguna'
    let institution = user.participantProfile?.institution || user.employee?.institution || 'DISKOP Banjarbaru'
    let position = roleLabel

    if (user.employee) {
      employmentStatus = 'Pegawai / Staf'
      institution = user.employee.department || user.employee.workUnit || user.employee.institution || 'DISKOP Banjarbaru'
      position = user.employee.position || roleLabel
    } else if (user.trainerProfile) {
      employmentStatus = 'Instruktur / Trainer'
      institution = user.trainerProfile.specialization || 'DISKOP Banjarbaru'
      position = 'Trainer'
    } else if (user.vendorProfile) {
      employmentStatus = 'Mitra / Vendor'
      institution = user.vendorProfile.companyName || '-'
      position = user.vendorProfile.industrySector || 'Vendor'
    } else if (user.participantProfile) {
      employmentStatus = 'Peserta'
      institution = user.participantProfile.institution || '-'
      position = user.participantProfile.batchLabel || roleLabel
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          id: user.id,
          fullName: user.fullName,
          username: user.username || '-',
          email: user.email,
          nip: user.nip || user.employee?.nip || null,
          avatarUrl,
          phoneNumber: user.profile?.phone || user.employee?.phone || null,
          phoneDisplay: formatPhoneDisplay(user.profile?.phone || user.employee?.phone),
          roleLabel,
          isActive: user.isActive,
          verified: Boolean(
            user.isActive && (user.trainerProfile ? user.trainerProfile.isVerified : true)
          ),
          location,
          joinedAt: formatJoinedFullDate(user.createdAt),
          personal: {
            fullName: user.fullName,
            nikMasked: maskNikValue(rawNik),
            birthPlace: user.profile?.birthPlace || user.employee?.birthPlace || '-',
            birthDateFormatted: formatIndoDate(user.profile?.birthDate ?? user.employee?.birthDate),
            genderLabel: formatGenderLabel(user.profile?.gender || user.employee?.gender)
          },
          domicile: {
            provinceName: user.profile?.provinceName || '-',
            regencyName: user.profile?.regencyName || '-',
            districtName: user.profile?.districtName || '-',
            villageName: user.profile?.villageName || '-',
            postalCode: user.profile?.postalCode || '-',
            address: user.profile?.address || user.employee?.address || '-'
          },
          education: {
            education: user.participantProfile?.education || user.employee?.education || '-',
            institution: user.participantProfile?.institution || user.employee?.institution || '-',
            graduationYear: user.participantProfile?.graduationYear || '-'
          },
          employment: {
            status: employmentStatus,
            institution,
            position
          }
        }
      },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0'
        }
      }
    )
  } catch (error) {
    console.error('GET /api/account/profile/overview error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat data profil.' },
      { status: 500 }
    )
  }
}
