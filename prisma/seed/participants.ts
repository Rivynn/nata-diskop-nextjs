import { fakerID_ID as faker } from '@faker-js/faker'
import bcrypt from 'bcryptjs'

import {
  ParticipantVerificationStatus,
  UserStatus,
  type PrismaClient
} from '@/generated/prisma/client'

type SeedParticipantOptions = {
  count?: number
  password?: string
}

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function randomChance(probability: number): boolean {
  return Math.random() < probability
}

function pickVerificationStatus(): ParticipantVerificationStatus {
  const roll = Math.random()

  if (roll < 0.7) return ParticipantVerificationStatus.VERIFIED
  if (roll < 0.88) return ParticipantVerificationStatus.PENDING

  return ParticipantVerificationStatus.REJECTED
}

function pickUserStatus(verification: ParticipantVerificationStatus): {
  status: UserStatus
  isActive: boolean
} {
  if (verification === ParticipantVerificationStatus.VERIFIED) {
    return { status: UserStatus.ACTIVE, isActive: true }
  }

  if (verification === ParticipantVerificationStatus.PENDING) {
    return randomChance(0.6)
      ? { status: UserStatus.ACTIVE, isActive: true }
      : { status: UserStatus.PENDING, isActive: false }
  }

  return randomChance(0.4)
    ? { status: UserStatus.INACTIVE, isActive: false }
    : { status: UserStatus.ACTIVE, isActive: true }
}

export async function seedParticipants(
  prisma: PrismaClient,
  actorUserId?: string,
  options: SeedParticipantOptions = {}
) {
  const count = options.count ?? 250
  const passwordHash = await bcrypt.hash(options.password ?? 'password123', 10)

  const participantRole = await prisma.role.findUnique({ where: { name: 'PARTICIPANT' } })

  if (!participantRole) {
    console.warn('⚠️ Role PARTICIPANT belum ada, skip seedParticipants')

    return []
  }

  const educations = ['sma', 'd3', 's1', 's2']
  const majors = [
    'Teknik Informatika',
    'Sistem Informasi',
    'Manajemen Bisnis',
    'Akuntansi',
    'Administrasi Niaga',
    'Ilmu Komunikasi',
    'Teknik Industri'
  ]
  const occupations = [
    'entrepreneur',
    'employee',
    'asn',
    'pppk',
    'student',
    'jobseeker',
    'other'
  ]
  const interests = [
    'technology',
    'digital',
    'entrepreneurship',
    'management',
    'industry',
    'administration',
    'finance'
  ]
  const purposes = [
    'competency',
    'job',
    'career',
    'current-job',
    'business',
    'business-development',
    'certification'
  ]
  const businessFields = [
    'Kuliner & F&B',
    'Fashion & Kriya',
    'Jasa Digital',
    'Perdagangan Umum',
    'Pertanian & Olahan'
  ]
  const companies = [
    'PT Banua Digital Nusantara',
    'CV Borneo Kreatif',
    'Dinas Koperasi & UKM',
    'PT Mandiri Sejahtera',
    'Koperasi Maju Bersama'
  ]
  const positions = [
    'Staf Operasional',
    'Admin Keuangan',
    'Digital Marketing Staff',
    'Koordinator Program',
    'Staf Administrasi'
  ]
  const batches = ['Batch 2026-01', 'Batch 2026-02', 'Batch 2026-03', 'Batch 2026-04']
  const regencies = [
    { code: '6372', name: 'Kota Banjarbaru', postalCode: '70711' },
    { code: '6303', name: 'Kabupaten Banjar', postalCode: '70613' },
    { code: '6371', name: 'Kota Banjarmasin', postalCode: '70111' },
    { code: '6301', name: 'Kabupaten Tanah Laut', postalCode: '70815' }
  ]

  const createdUsers: {
    id: string
    fullName: string
    verificationStatus: ParticipantVerificationStatus
  }[] = []

  for (let i = 1; i <= count; i++) {
    const firstName = faker.person.firstName()
    const lastName = faker.person.lastName()
    const fullName = `${firstName} ${lastName}`
    const idxStr = String(i).padStart(4, '0')
    const username = `peserta.${idxStr}`
    const email = `peserta.${idxStr}@mail.example.com`
    const participantCode = `PST-2026-${idxStr}`
    const nik = `6372${String(100000000000 + i).slice(0, 12)}`
    const regency = randomItem(regencies)

    const verificationStatus = pickVerificationStatus()
    const { status: userStatus, isActive } = pickUserStatus(verificationStatus)
    const education = randomItem(educations)
    const major = randomItem(majors)
    const occupation = randomItem(occupations)
    const interest = randomItem(interests)
    const purpose = randomItem(purposes)
    const batchLabel = randomItem(batches)
    const graduationYear = String(faker.number.int({ min: 2015, max: 2025 }))
    const institution =
      education === 'sma'
        ? `SMKN ${faker.number.int({ min: 1, max: 5 })} Banjarbaru`
        : randomItem([
          'Universitas Lambung Mangkurat',
          'Politeknik Negeri Banjarmasin',
          'Universitas Islam Kalimantan',
          'Universitas Muhammadiyah Banjarmasin'
        ])

    const isOrgWorker =
      occupation === 'employee' || occupation === 'asn' || occupation === 'pppk'
    const isEntrepreneur = occupation === 'entrepreneur'

    const companyName = isOrgWorker ? randomItem(companies) : null
    const position = isOrgWorker ? randomItem(positions) : null
    const businessName = isEntrepreneur ? `Usaha ${firstName} ${lastName}` : null
    const businessField = isEntrepreneur ? randomItem(businessFields) : null

    const motivation = `Ingin meningkatkan kompetensi di bidang ${interest} untuk ${purpose} serta menerapkan ilmu pelatihan secara konsisten.`

    const user = await prisma.user.upsert({
      where: { username },
      update: {
        fullName,
        email,
        status: userStatus,
        isActive,
        ...(actorUserId ? { updatedById: actorUserId } : {})
      },
      create: {
        username,
        email,
        fullName,
        passwordHash,
        status: userStatus,
        isActive,
        ...(actorUserId ? { createdById: actorUserId, updatedById: actorUserId } : {})
      }
    })

    await prisma.profile.upsert({
      where: { userId: user.id },
      update: {
        nik,
        phone: faker.phone.number(),
        gender: randomItem(['MALE', 'FEMALE']),
        birthPlace: regency.name,
        birthDate: faker.date.birthdate({ min: 19, max: 45, mode: 'age' }),
        regencyCode: regency.code,
        regencyName: regency.name,
        provinceCode: '63',
        provinceName: 'Kalimantan Selatan',
        postalCode: regency.postalCode,
        address: faker.location.streetAddress(),
        avatarUrl: `/images/avatars/${((i - 1) % 20) + 1}.png`
      },
      create: {
        userId: user.id,
        nik,
        phone: faker.phone.number(),
        gender: randomItem(['MALE', 'FEMALE']),
        birthPlace: regency.name,
        birthDate: faker.date.birthdate({ min: 19, max: 45, mode: 'age' }),
        regencyCode: regency.code,
        regencyName: regency.name,
        provinceCode: '63',
        provinceName: 'Kalimantan Selatan',
        postalCode: regency.postalCode,
        address: faker.location.streetAddress(),
        avatarUrl: `/images/avatars/${((i - 1) % 20) + 1}.png`
      }
    })

    const verificationNotes =
      verificationStatus === ParticipantVerificationStatus.VERIFIED
        ? 'Data dan identitas terverifikasi'
        : verificationStatus === ParticipantVerificationStatus.REJECTED
          ? 'Dokumen belum sesuai, perlu diperbarui'
          : null

    const verifiedAt =
      verificationStatus === ParticipantVerificationStatus.VERIFIED ? new Date() : null

    await prisma.participantProfile.upsert({
      where: { userId: user.id },
      update: {
        institution,
        education,
        major,
        graduationYear,
        occupation,
        companyName,
        position,
        businessName,
        businessField,
        interest,
        purpose,
        motivation,
        batchLabel,
        verificationStatus,
        verificationNotes,
        verifiedAt
      },
      create: {
        userId: user.id,
        participantCode,
        institution,
        education,
        major,
        graduationYear,
        occupation,
        companyName,
        position,
        businessName,
        businessField,
        interest,
        purpose,
        motivation,
        batchLabel,
        verificationStatus,
        verificationNotes,
        verifiedAt
      }
    })

    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId: participantRole.id } },
      update: {},
      create: {
        userId: user.id,
        roleId: participantRole.id,
        ...(actorUserId ? { assignedById: actorUserId, note: 'Seed data peserta' } : {})
      }
    })

    createdUsers.push({
      id: user.id,
      fullName,
      verificationStatus
    })
  }

  console.log(`✅ Seeded ${createdUsers.length} participants`)

  return createdUsers
}
