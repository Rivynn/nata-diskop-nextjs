import { randomUUID } from 'crypto'
import { mkdir, writeFile } from 'fs/promises'
import path from 'path'

import bcrypt from 'bcryptjs'

import {
  AuditAction,
  EngagementStatus,
  EngagementType,
  PanelType,
  TrainerDocumentStatus,
  TrainerDocumentType,
  UserStatus,
  type PrismaClient
} from '@/generated/prisma/client'

/* ============================================================
   ERROR & SHARED TYPES
============================================================ */

export class InstructorServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'InstructorServiceError'
    this.statusCode = statusCode
  }
}

export type ChipColor = 'primary' | 'secondary' | 'success' | 'error' | 'warning' | 'info'

export type InstructorCardDTO = {
  id: string // TrainerProfile.id
  userId: string
  name: string
  username: string
  avatar: string
  position: string
  description: string
  rating: number
  totalReviews: number
  totalTrainings: number
  totalParticipants: number
  status: 'active' | 'inactive'
  isFavorite: boolean
  isPopular: boolean
  expertise: {
    id: number
    title: string
    color: ChipColor
  }[]
  participants: {
    name: string
    avatar: string
  }[]
}

export type OrganizationFormOption = {
  key: string
  id: number
  source: 'vendor' | 'organization'
  name: string
  type: string
  city: string
}

export type ExpertiseOptionDTO = {
  id: number
  name: string
  color: ChipColor
}

export type FormDocumentKey = 'ktp' | 'ijazah' | 'kompetensi' | 'pelatihan'

export type SaveInstructorPayload = {
  username?: string
  email?: string
  password?: string
  passwordConfirmation?: string
  avatarDataUrl?: string
  avatarUrl?: string

  // Personal & Contact
  fullName: string
  nik?: string
  birthPlace?: string
  birthDate?: string | null
  gender?: string
  nationality?: string
  maritalStatus?: string
  religion?: string
  phone?: string
  address?: string

  // Region
  province?: string
  provinceName?: string
  regency?: string
  regencyName?: string
  district?: string
  districtName?: string
  village?: string
  villageName?: string
  postalCode?: string

  // Professional & Profile Promotion / Bio
  education?: string
  institution?: string
  major?: string
  graduationYear?: string | number | null
  position?: string
  experienceYears?: string | number | null
  specialization?: string
  bio?: string
  description?: string
  isVerified?: boolean
  expertiseIds?: number[]

  // Engagement
  engagementType: 'permanent' | 'contract' | 'unattached'
  organizationId?: number | null
  organizationSource?: 'vendor' | 'organization' | null
  organizationName?: string | null
  startDate?: string | null
  endDate?: string | null
  status: 'active' | 'inactive' | 'ended'

  // Documents (Edit mode retention + Multipart files)
  retainedSlotKeys?: FormDocumentKey[]
  retainedAdditionalIds?: string[]
  slotFiles?: Partial<Record<FormDocumentKey, File>>
  additionalFiles?: File[]
}

export type InstructorFormResponseDTO = {
  id: string
  userId: string
  trainerCode: string | null
  avatarUrl: string
  username: string
  email: string
  fullName: string
  nik: string
  birthPlace: string
  birthDate: string | null
  gender: string
  nationality: string
  maritalStatus: string
  religion: string
  phone: string
  address: string
  province: string
  provinceName: string
  regency: string
  regencyName: string
  district: string
  districtName: string
  village: string
  villageName: string
  postalCode: string
  education: string
  institution: string
  major: string
  graduationYear: string
  position: string
  experienceYears: string
  specialization: string
  bio: string
  description: string
  isVerified: boolean
  expertiseIds: number[]
  engagementType: 'permanent' | 'contract' | 'unattached'
  organization: {
    id: number
    source?: 'vendor' | 'organization'
    name: string
    type: string
    city: string
  } | null
  startDate: string | null
  endDate: string | null
  status: 'active' | 'inactive' | 'ended'
  documents: {
    id: string
    key: FormDocumentKey | 'additional'
    title: string
    description: string | null
    fileUrl: string
    fileName: string
    fileSize: number
    mimeType: string
    status: 'new' | 'verified' | 'rejected'
  }[]
}

/* ============================================================
   CONSTANTS & MAPPERS
============================================================ */

const VALID_COLORS: ChipColor[] = [
  'primary',
  'secondary',
  'success',
  'error',
  'warning',
  'info'
]

const RESERVED_USERNAMES = new Set([
  'admin',
  'administrator',
  'diskop',
  'pelatih',
  'instruktur',
  'system',
  'root',
  'superuser'
])

const DOC_KEY_TO_ENUM: Record<FormDocumentKey, TrainerDocumentType> = {
  ktp: TrainerDocumentType.KTP,
  ijazah: TrainerDocumentType.IJAZAH,
  kompetensi: TrainerDocumentType.KOMPETENSI,
  pelatihan: TrainerDocumentType.PELATIHAN
}

const ENUM_TO_DOC_KEY: Record<TrainerDocumentType, FormDocumentKey | 'additional'> = {
  [TrainerDocumentType.KTP]: 'ktp',
  [TrainerDocumentType.IJAZAH]: 'ijazah',
  [TrainerDocumentType.KOMPETENSI]: 'kompetensi',
  [TrainerDocumentType.PELATIHAN]: 'pelatihan',
  [TrainerDocumentType.ADDITIONAL]: 'additional'
}

const DOC_TITLES: Record<FormDocumentKey, string> = {
  ktp: 'KTP',
  ijazah: 'Ijazah Terakhir',
  kompetensi: 'Sertifikat Kompetensi',
  pelatihan: 'Sertifikat Pelatihan'
}

function normalizeColor(color?: string | null): ChipColor {
  if (color && (VALID_COLORS as string[]).includes(color)) {
    return color as ChipColor
  }
  return 'primary'
}

function toEngagementTypeEnum(val?: string): EngagementType {
  if (val === 'contract') return EngagementType.CONTRACT
  if (val === 'unattached') return EngagementType.UNATTACHED
  return EngagementType.PERMANENT
}

function fromEngagementTypeEnum(val: EngagementType): 'permanent' | 'contract' | 'unattached' {
  if (val === EngagementType.CONTRACT) return 'contract'
  if (val === EngagementType.UNATTACHED) return 'unattached'
  return 'permanent'
}

function toEngagementStatusEnum(val?: string): EngagementStatus {
  if (val === 'inactive') return EngagementStatus.INACTIVE
  if (val === 'ended') return EngagementStatus.ENDED
  return EngagementStatus.ACTIVE
}

function fromEngagementStatusEnum(val: EngagementStatus): 'active' | 'inactive' | 'ended' {
  if (val === EngagementStatus.INACTIVE) return 'inactive'
  if (val === EngagementStatus.ENDED) return 'ended'
  return 'active'
}

function fromDocStatusEnum(val: TrainerDocumentStatus): 'new' | 'verified' | 'rejected' {
  if (val === TrainerDocumentStatus.VERIFIED) return 'verified'
  if (val === TrainerDocumentStatus.REJECTED) return 'rejected'
  return 'new'
}

function parseOptionalDate(val?: string | null): Date | null {
  if (!val) return null
  const d = new Date(val)
  return Number.isNaN(d.getTime()) ? null : d
}

function normalizePhoneForDb(raw?: string): string | null {
  if (!raw) return null
  let digits = raw.replace(/\D/g, '')
  if (!digits) return null
  if (digits.startsWith('62')) digits = digits.slice(2)
  else if (digits.startsWith('0')) digits = digits.slice(1)
  return digits ? `+62${digits}` : null
}

function stripPhonePrefixForForm(dbPhone?: string | null): string {
  if (!dbPhone) return ''
  let digits = dbPhone.replace(/\D/g, '')
  if (digits.startsWith('62')) digits = digits.slice(2)
  else if (digits.startsWith('0')) digits = digits.slice(1)
  return digits
}

async function saveBase64Avatar(dataUrl: string): Promise<string> {
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/)
  if (!match) {
    throw new InstructorServiceError('Format gambar avatar tidak valid.', 400)
  }

  const mime = match[1]
  const buffer = Buffer.from(match[2], 'base64')

  if (buffer.byteLength > 3 * 1024 * 1024) {
    throw new InstructorServiceError('Ukuran foto profil maksimal 3 MB.', 400)
  }

  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg'
  const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'instructors', 'avatars')
  await mkdir(uploadDir, { recursive: true })

  const filename = `avatar-${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`
  await writeFile(path.join(uploadDir, filename), buffer)

  return `/uploads/instructors/avatars/${filename}`
}

async function resolveInstructorEngagementOrg(
  tx: Parameters<Parameters<PrismaClient['$transaction']>[0]>[0],
  payload: SaveInstructorPayload,
  engagementTypeEnum: EngagementType
): Promise<{
  vendorId: number | null
  organizationId: number | null
  organizationName: string | null
}> {
  if (engagementTypeEnum === EngagementType.UNATTACHED) {
    return {
      vendorId: null,
      organizationId: null,
      organizationName: null
    }
  }

  if (payload.organizationSource === 'vendor' && payload.organizationId) {
    const vendor = await tx.vendor.findUnique({
      where: { id: Number(payload.organizationId) },
      select: { id: true, companyName: true }
    })
    if (vendor) {
      return {
        vendorId: vendor.id,
        organizationId: null,
        organizationName: vendor.companyName
      }
    }
  }

  if (payload.organizationSource === 'organization' && payload.organizationId) {
    const org = await tx.organization.findUnique({
      where: { id: Number(payload.organizationId) },
      select: { id: true, name: true }
    })
    if (org) {
      return {
        vendorId: null,
        organizationId: org.id,
        organizationName: org.name
      }
    }
  }

  if (payload.organizationId) {
    const vendor = await tx.vendor.findUnique({
      where: { id: Number(payload.organizationId) },
      select: { id: true, companyName: true }
    })
    if (vendor) {
      return {
        vendorId: vendor.id,
        organizationId: null,
        organizationName: vendor.companyName
      }
    }

    const org = await tx.organization.findUnique({
      where: { id: Number(payload.organizationId) },
      select: { id: true, name: true }
    })
    if (org) {
      return {
        vendorId: null,
        organizationId: org.id,
        organizationName: org.name
      }
    }
  }

  if (payload.organizationName?.trim()) {
    const cleanName = payload.organizationName.trim()
    const vendor = await tx.vendor.findFirst({
      where: { companyName: cleanName, deletedAt: null },
      select: { id: true, companyName: true }
    })
    if (vendor) {
      return {
        vendorId: vendor.id,
        organizationId: null,
        organizationName: vendor.companyName
      }
    }

    const org = await tx.organization.upsert({
      where: { name: cleanName },
      update: {},
      create: { name: cleanName }
    })
    return {
      vendorId: null,
      organizationId: org.id,
      organizationName: org.name
    }
  }

  return {
    vendorId: null,
    organizationId: null,
    organizationName: null
  }
}

async function saveDocumentFile(file: File, folder: string) {
  const allowedMimes = ['application/pdf', 'image/jpeg', 'image/png']
  if (!allowedMimes.includes(file.type)) {
    throw new InstructorServiceError(
      `File "${file.name}" harus berformat PDF, JPG, atau PNG.`,
      400
    )
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new InstructorServiceError(`Ukuran file "${file.name}" maksimal 5 MB.`, 400)
  }

  const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'instructors', folder)
  await mkdir(uploadDir, { recursive: true })

  const safeExt = path.extname(file.name) || (file.type === 'application/pdf' ? '.pdf' : '.jpg')
  const storedName = `${Date.now()}-${randomUUID().slice(0, 8)}${safeExt}`
  const bytes = Buffer.from(await file.arrayBuffer())

  await writeFile(path.join(uploadDir, storedName), bytes)

  return {
    fileUrl: `/uploads/instructors/${folder}/${storedName}`,
    fileName: file.name,
    fileSize: file.size,
    mimeType: file.type
  }
}

async function generateTrainerCode(prisma: PrismaClient): Promise<string> {
  const year = new Date().getFullYear()
  const count = await prisma.trainerProfile.count()
  const seq = String(count + 1).padStart(4, '0')
  const candidate = `TRN-${year}-${seq}`

  const exists = await prisma.trainerProfile.findUnique({
    where: { trainerCode: candidate },
    select: { id: true }
  })

  if (!exists) return candidate
  return `TRN-${year}-${randomUUID().slice(0, 5).toUpperCase()}`
}

/* ============================================================
   STATUS & POPULARITY TREND
============================================================ */

export async function toggleInstructorStatusService(
  prisma: PrismaClient,
  instructorId: string,
  nextStatus: 'active' | 'inactive',
  updatedById?: string | null
) {
  const cleanId = instructorId?.trim()
  if (!cleanId) {
    throw new InstructorServiceError('ID pelatih tidak valid.', 400)
  }

  if (nextStatus !== 'active' && nextStatus !== 'inactive') {
    throw new InstructorServiceError('Status pelatih tidak valid.', 400)
  }

  const existing = await prisma.trainerProfile.findFirst({
    where: {
      OR: [{ id: cleanId }, { userId: cleanId }],
      user: { deletedAt: null }
    },
    select: {
      id: true,
      userId: true,
      trainerCode: true,
      user: {
        select: { id: true, fullName: true }
      }
    }
  })

  if (!existing) {
    throw new InstructorServiceError('Data pelatih tidak ditemukan.', 404)
  }

  const isActive = nextStatus === 'active'
  const engagementStatus = isActive
    ? EngagementStatus.ACTIVE
    : EngagementStatus.INACTIVE

  await prisma.$transaction(async tx => {
    await tx.trainerProfile.update({
      where: { id: existing.id },
      data: { engagementStatus }
    })

    await tx.user.update({
      where: { id: existing.userId },
      data: {
        isActive,
        status: isActive ? UserStatus.ACTIVE : UserStatus.INACTIVE,
        ...(updatedById ? { updatedById } : {})
      }
    })
  })

  return {
    id: existing.id,
    userId: existing.userId,
    status: nextStatus
  }
}

export function computeIsPopularByTrend(params: {
  isActive: boolean
  recentActivityCount: number
  previousActivityCount: number
}): boolean {
  if (!params.isActive || params.recentActivityCount < 2) {
    return false
  }

  const delta = params.recentActivityCount - params.previousActivityCount

  if (params.previousActivityCount === 0) {
    return params.recentActivityCount >= 3
  }

  return params.recentActivityCount >= params.previousActivityCount * 1.2 && delta >= 1
}

/* ============================================================
   LIST INSTRUCTORS (CARD VIEW)
============================================================ */

export async function listInstructorsService(
  prisma: PrismaClient,
  currentUserId?: string | null
): Promise<{
  instructors: InstructorCardDTO[]
  expertiseCatalog: ExpertiseOptionDTO[]
}> {
  const now = new Date()
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000)

  const [profiles, expertises] = await Promise.all([
    prisma.trainerProfile.findMany({
      where: {
        user: {
          deletedAt: null
        }
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            username: true,
            isActive: true,
            profile: {
              select: {
                avatarUrl: true
              }
            }
          }
        },
        expertises: {
          include: {
            expertise: {
              select: {
                id: true,
                name: true,
                color: true
              }
            }
          },
          orderBy: [{ isPrimary: 'desc' }, { expertise: { name: 'asc' } }]
        },
        favoritedBy: currentUserId
          ? {
            where: { userId: currentUserId },
            select: { trainerProfileId: true }
          }
          : false
      },
      orderBy: [{ totalParticipants: 'desc' }, { createdAt: 'desc' }]
    }),
    prisma.expertise.findMany({
      where: {
        isActive: true,
        deletedAt: null
      },
      select: {
        id: true,
        name: true,
        color: true
      },
      orderBy: { name: 'asc' }
    })
  ])

  const trainerIds = profiles.map(p => p.id)

  const recentCounts = new Map<string, number>()
  const previousCounts = new Map<string, number>()

  if (trainerIds.length > 0) {
    const [recentParticipations, recentRatings] = await Promise.all([
      prisma.trainingParticipant.findMany({
        where: {
          joinedAt: { gte: sixtyDaysAgo },
          training: {
            deletedAt: null,
            instructors: {
              some: {
                trainerProfileId: { in: trainerIds }
              }
            }
          }
        },
        select: {
          joinedAt: true,
          training: {
            select: {
              instructors: {
                where: { trainerProfileId: { in: trainerIds } },
                select: { trainerProfileId: true }
              }
            }
          }
        }
      }),
      prisma.trainerRating.findMany({
        where: {
          trainerProfileId: { in: trainerIds },
          isVisible: true,
          createdAt: { gte: sixtyDaysAgo }
        },
        select: {
          createdAt: true,
          trainerProfileId: true
        }
      })
    ])

    for (const row of recentParticipations) {
      const targetMap = row.joinedAt >= thirtyDaysAgo ? recentCounts : previousCounts
      for (const inst of row.training.instructors) {
        targetMap.set(
          inst.trainerProfileId,
          (targetMap.get(inst.trainerProfileId) ?? 0) + 1
        )
      }
    }

    for (const row of recentRatings) {
      const targetMap = row.createdAt >= thirtyDaysAgo ? recentCounts : previousCounts
      targetMap.set(
        row.trainerProfileId,
        (targetMap.get(row.trainerProfileId) ?? 0) + 1
      )
    }
  }

  const instructors: InstructorCardDTO[] = profiles.map(p => {
    const isActive =
      p.engagementStatus === EngagementStatus.ACTIVE && p.user.isActive

    const recentActivityCount = recentCounts.get(p.id) ?? 0
    const previousActivityCount = previousCounts.get(p.id) ?? 0

    const hasTrendData = recentActivityCount > 0 || previousActivityCount > 0
    const isPopular = hasTrendData
      ? computeIsPopularByTrend({
        isActive,
        recentActivityCount,
        previousActivityCount
      })
      : isActive && (p.totalParticipants ?? 0) >= 300

    return {
      id: p.id,
      userId: p.user.id,
      name: p.user.fullName,
      username: p.user.username ? `@${p.user.username}` : '',
      avatar: p.user.profile?.avatarUrl || '/images/avatars/1.png',
      position: p.position || p.specialization || 'Pelatih',
      description: p.description || p.bio || '',
      rating: Number(p.rating ?? 0),
      totalReviews: p.totalReviews ?? 0,
      totalTrainings: p.totalTrainings ?? 0,
      totalParticipants: p.totalParticipants ?? 0,
      status: isActive ? 'active' : 'inactive',
      isFavorite: Array.isArray(p.favoritedBy) ? p.favoritedBy.length > 0 : false,
      isPopular,
      expertise: p.expertises.map(te => ({
        id: te.expertise.id,
        title: te.expertise.name,
        color: normalizeColor(te.expertise.color)
      })),
      participants: []
    }
  })

  const expertiseCatalog: ExpertiseOptionDTO[] = expertises.map(e => ({
    id: e.id,
    name: e.name,
    color: normalizeColor(e.color)
  }))

  return { instructors, expertiseCatalog }
}

/* ============================================================
   FORM MASTER OPTIONS & CHECK USERNAME
============================================================ */

export async function getInstructorFormOptionsService(prisma: PrismaClient) {
  const [vendors, organizationsRaw, expertises] = await Promise.all([
    prisma.vendor.findMany({
      where: {
        deletedAt: null
      },
      orderBy: { companyName: 'asc' },
      select: {
        id: true,
        companyName: true,
        industrySector: true,
        city: true,
        status: true
      }
    }),
    prisma.organization.findMany({
      where: {
        isActive: true
      },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        type: true,
        city: true
      }
    }),
    prisma.expertise.findMany({
      where: { isActive: true, deletedAt: null },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, color: true }
    })
  ])

  const vendorOptions: OrganizationFormOption[] = vendors.map(v => ({
    key: `vendor-${v.id}`,
    id: v.id,
    source: 'vendor',
    name: v.companyName,
    type: v.industrySector || 'Vendor / Perusahaan Mitra',
    city: v.city || '-'
  }))

  const orgOptions: OrganizationFormOption[] = organizationsRaw.map(o => ({
    key: `org-${o.id}`,
    id: o.id,
    source: 'organization',
    name: o.name,
    type: o.type || 'Instansi / Organisasi',
    city: o.city || '-'
  }))

  const organizations: OrganizationFormOption[] = [...vendorOptions, ...orgOptions].sort(
    (a, b) => a.name.localeCompare(b.name, 'id')
  )

  return {
    organizations,
    expertises: expertises.map(e => ({
      id: e.id,
      name: e.name,
      color: normalizeColor(e.color)
    }))
  }
}

export async function checkInstructorUsernameService(
  prisma: PrismaClient,
  username: string,
  excludeUserId?: string
): Promise<{ available: boolean; message?: string }> {
  const clean = username.trim().toLowerCase()

  if (!clean) {
    return { available: false, message: 'Username wajib diisi.' }
  }
  if (clean.length < 4 || clean.length > 20) {
    return { available: false, message: 'Username harus 4–20 karakter.' }
  }
  if (!/^[a-z0-9._]+$/.test(clean)) {
    return {
      available: false,
      message: 'Username hanya boleh huruf kecil, angka, titik, dan underscore.'
    }
  }
  if (RESERVED_USERNAMES.has(clean)) {
    return { available: false, message: 'Username tidak tersedia untuk digunakan.' }
  }

  const existing = await prisma.user.findFirst({
    where: {
      username: clean,
      ...(excludeUserId ? { NOT: { id: excludeUserId } } : {})
    },
    select: { id: true }
  })

  if (existing) {
    return {
      available: false,
      message: 'Username sudah digunakan. Silakan pilih username lain.'
    }
  }

  return { available: true }
}

/* ============================================================
   GET DETAIL & GET FORM DATA (EDIT MODE)
============================================================ */

export async function getInstructorDetailService(
  prisma: PrismaClient,
  instructorId: string
) {
  const cleanId = instructorId?.trim()
  if (!cleanId) {
    throw new InstructorServiceError('ID pelatih tidak valid.', 400)
  }

  const row = await prisma.trainerProfile.findFirst({
    where: {
      OR: [{ id: cleanId }, { userId: cleanId }],
      user: { deletedAt: null }
    },
    include: {
      user: { include: { profile: true } },
      organization: true,
      expertises: {
        orderBy: [{ isPrimary: 'desc' }, { expertise: { name: 'asc' } }],
        include: { expertise: true }
      },
      documents: { orderBy: { createdAt: 'desc' } }
    }
  })

  if (!row) {
    throw new InstructorServiceError('Data pelatih tidak ditemukan.', 404)
  }

  const p = row.user.profile

  return {
    id: row.id,
    userId: row.user.id,
    trainerCode: row.trainerCode,
    fullName: row.user.fullName,
    username: row.user.username ? `@${row.user.username}` : '',
    email: row.user.email,
    avatarUrl: p?.avatarUrl || '/images/avatars/default.png',
    nik: p?.nik ?? null,
    phone: p?.phone ?? null,
    birthPlace: p?.birthPlace ?? null,
    birthDate: p?.birthDate ? p.birthDate.toISOString().slice(0, 10) : null,
    gender: p?.gender ?? null,
    nationality: p?.nationality ?? null,
    maritalStatus: p?.maritalStatus ?? null,
    religion: p?.religion ?? null,
    address: p?.address ?? null,
    provinceName: p?.provinceName ?? null,
    regencyName: p?.regencyName ?? null,
    districtName: p?.districtName ?? null,
    villageName: p?.villageName ?? null,
    postalCode: p?.postalCode ?? null,
    education: row.education,
    institution: row.institution,
    major: row.major,
    graduationYear: row.graduationYear,
    position: row.position,
    experienceYears: row.experienceYears ?? 0,
    specialization: row.specialization,
    bio: row.bio,
    description: row.description,
    isVerified: row.isVerified,
    engagementType: fromEngagementTypeEnum(row.engagementType),
    engagementStatus: fromEngagementStatusEnum(row.engagementStatus),
    organizationId: row.organization?.id ?? row.organizationId ?? null,
    organizationName: row.organization?.name ?? row.organizationName ?? null,
    engagementStartDate: row.engagementStartDate
      ? row.engagementStartDate.toISOString().slice(0, 10)
      : null,
    engagementEndDate: row.engagementEndDate
      ? row.engagementEndDate.toISOString().slice(0, 10)
      : null,
    rating: Number(row.rating ?? 0),
    totalReviews: row.totalReviews ?? 0,
    totalTrainings: row.totalTrainings ?? 0,
    totalParticipants: row.totalParticipants ?? 0,
    expertises: row.expertises.map(te => ({
      id: te.expertise.id,
      name: te.expertise.name,
      color: normalizeColor(te.expertise.color),
      isPrimary: te.isPrimary
    })),
    documents: row.documents.map(doc => ({
      id: doc.id,
      publicId: doc.publicId,
      documentType: doc.documentType,
      title: doc.title,
      description: doc.description,
      fileUrl: doc.fileUrl,
      fileName: doc.fileName,
      fileSize: doc.fileSize,
      mimeType: doc.mimeType,
      status: doc.status,
      rejectionReason: doc.rejectionReason,
      createdAt: doc.createdAt.toISOString()
    })),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString()
  }
}

export async function getInstructorFormDataService(
  prisma: PrismaClient,
  instructorId: string
): Promise<InstructorFormResponseDTO> {
  const cleanId = instructorId?.trim()
  if (!cleanId) {
    throw new InstructorServiceError('ID pelatih tidak valid.', 400)
  }

  const row = await prisma.trainerProfile.findFirst({
    where: {
      OR: [{ id: cleanId }, { userId: cleanId }],
      user: { deletedAt: null }
    },
    include: {
      user: { include: { profile: true } },
      vendor: true,
      organization: true,
      expertises: { orderBy: [{ isPrimary: 'desc' }] },
      documents: { orderBy: { createdAt: 'desc' } }
    }
  })

  if (!row) {
    throw new InstructorServiceError('Data pelatih tidak ditemukan.', 404)
  }

  const p = row.user.profile

  return {
    id: row.id,
    userId: row.user.id,
    trainerCode: row.trainerCode,
    avatarUrl: p?.avatarUrl || '/images/avatars/default.png',
    username: row.user.username || '',
    email: row.user.email || '',
    fullName: row.user.fullName,
    nik: p?.nik || '',
    birthPlace: p?.birthPlace || '',
    birthDate: p?.birthDate ? p.birthDate.toISOString().slice(0, 10) : null,
    gender: p?.gender || '',
    nationality: p?.nationality || 'Indonesia',
    maritalStatus: p?.maritalStatus || '',
    religion: p?.religion || '',
    phone: stripPhonePrefixForForm(p?.phone),
    address: p?.address || '',
    province: p?.provinceCode || '',
    provinceName: p?.provinceName || '',
    regency: p?.regencyCode || '',
    regencyName: p?.regencyName || '',
    district: p?.districtCode || '',
    districtName: p?.districtName || '',
    village: p?.villageCode || '',
    villageName: p?.villageName || '',
    postalCode: p?.postalCode || '',
    education: row.education || '',
    institution: row.institution || '',
    major: row.major || '',
    graduationYear: row.graduationYear ? String(row.graduationYear) : '',
    position: row.position || '',
    experienceYears:
      row.experienceYears !== null && row.experienceYears !== undefined
        ? String(row.experienceYears)
        : '',
    specialization: row.specialization || '',
    bio: row.bio || '',
    description: row.description || '',
    isVerified: Boolean(row.isVerified),
    expertiseIds: row.expertises.map(e => e.expertiseId),
    engagementType: fromEngagementTypeEnum(row.engagementType),
    organization: row.vendor
      ? {
        id: row.vendor.id,
        source: 'vendor',
        name: row.vendor.companyName,
        type: row.vendor.industrySector || 'Mitra Vendor',
        city: row.vendor.city || '-'
      }
      : row.organization
        ? {
          id: row.organization.id,
          source: 'organization',
          name: row.organization.name,
          type: row.organization.type || 'Instansi / Mitra',
          city: row.organization.city || '-'
        }
        : null,
    startDate: row.engagementStartDate
      ? row.engagementStartDate.toISOString().slice(0, 10)
      : null,
    endDate: row.engagementEndDate
      ? row.engagementEndDate.toISOString().slice(0, 10)
      : null,
    status: fromEngagementStatusEnum(row.engagementStatus),
    documents: row.documents.map(doc => ({
      id: doc.id,
      key: ENUM_TO_DOC_KEY[doc.documentType],
      title: doc.title,
      description: doc.description,
      fileUrl: doc.fileUrl,
      fileName: doc.fileName,
      fileSize: doc.fileSize,
      mimeType: doc.mimeType,
      status: fromDocStatusEnum(doc.status)
    }))
  }
}

/* ============================================================
   CREATE INSTRUCTOR
============================================================ */

export async function createInstructorService(
  prisma: PrismaClient,
  payload: SaveInstructorPayload,
  currentUserId?: string | null
) {
  const fullName = payload.fullName?.trim()

  if (!fullName || fullName.length < 3) {
    throw new InstructorServiceError('Nama lengkap pelatih minimal 3 karakter.', 400)
  }

  const cleanUsername = payload.username?.trim().toLowerCase() || ''
  const usernameCheck = await checkInstructorUsernameService(prisma, cleanUsername)

  if (!usernameCheck.available) {
    throw new InstructorServiceError(
      usernameCheck.message || 'Username tidak valid.',
      400
    )
  }

  if (!payload.password || payload.password.length < 8) {
    throw new InstructorServiceError('Kata sandi minimal 8 karakter.', 400)
  }

  if (
    payload.passwordConfirmation !== undefined &&
    payload.password !== payload.passwordConfirmation
  ) {
    throw new InstructorServiceError('Konfirmasi kata sandi tidak cocok.', 400)
  }

  const cleanEmail = payload.email?.trim().toLowerCase() || null

  if (cleanEmail) {
    const emailExists = await prisma.user.findUnique({
      where: { email: cleanEmail },
      select: { id: true }
    })

    if (emailExists) {
      throw new InstructorServiceError('Email sudah terdaftar di sistem.', 409)
    }
  }

  const cleanNik = payload.nik?.replace(/\D/g, '') || null
  if (cleanNik) {
    if (cleanNik.length !== 16) {
      throw new InstructorServiceError('NIK harus terdiri dari 16 digit.', 400)
    }
    const nikExists = await prisma.profile.findUnique({
      where: { nik: cleanNik },
      select: { id: true }
    })
    if (nikExists) {
      throw new InstructorServiceError('NIK sudah terdaftar pada pengguna lain.', 409)
    }
  }

  const engagementTypeEnum = toEngagementTypeEnum(payload.engagementType)
  const engagementStatusEnum = toEngagementStatusEnum(payload.status)
  const startDate =
    engagementTypeEnum === EngagementType.UNATTACHED
      ? null
      : parseOptionalDate(payload.startDate)
  const endDate =
    engagementTypeEnum === EngagementType.CONTRACT
      ? parseOptionalDate(payload.endDate)
      : null

  if (engagementTypeEnum === EngagementType.CONTRACT && (!startDate || !endDate)) {
    throw new InstructorServiceError(
      'Tanggal mulai dan berakhir wajib diisi untuk keterikatan kontrak.',
      400
    )
  }

  if (startDate && endDate && endDate < startDate) {
    throw new InstructorServiceError(
      'Tanggal berakhir tidak boleh sebelum tanggal mulai.',
      400
    )
  }

  let avatarUrl = payload.avatarUrl || '/images/avatars/default.png'
  if (payload.avatarDataUrl?.startsWith('data:image/')) {
    avatarUrl = await saveBase64Avatar(payload.avatarDataUrl)
  }

  const savedSlotDocs: {
    documentType: TrainerDocumentType
    title: string
    fileUrl: string
    fileName: string
    fileSize: number
    mimeType: string
  }[] = []

  if (payload.slotFiles) {
    for (const key of ['ktp', 'ijazah', 'kompetensi', 'pelatihan'] as FormDocumentKey[]) {
      const file = payload.slotFiles[key]
      if (file) {
        const stored = await saveDocumentFile(file, key)
        savedSlotDocs.push({
          documentType: DOC_KEY_TO_ENUM[key],
          title: DOC_TITLES[key],
          ...stored
        })
      }
    }
  }

  const savedAdditionalDocs: {
    documentType: TrainerDocumentType
    title: string
    fileUrl: string
    fileName: string
    fileSize: number
    mimeType: string
  }[] = []

  if (payload.additionalFiles?.length) {
    for (const file of payload.additionalFiles) {
      const stored = await saveDocumentFile(file, 'additional')
      savedAdditionalDocs.push({
        documentType: TrainerDocumentType.ADDITIONAL,
        title: 'Dokumen Pendukung',
        ...stored
      })
    }
  }

  const passwordHash = await bcrypt.hash(payload.password, 12)
  const trainerCode = await generateTrainerCode(prisma)

  const parsedGradYear =
    payload.graduationYear !== undefined &&
    payload.graduationYear !== null &&
    String(payload.graduationYear).trim() !== ''
      ? Number(payload.graduationYear)
      : null
  const graduationYear =
    parsedGradYear !== null && Number.isFinite(parsedGradYear) ? parsedGradYear : null

  const parsedExpYears =
    payload.experienceYears !== undefined &&
    payload.experienceYears !== null &&
    String(payload.experienceYears).trim() !== ''
      ? Number(payload.experienceYears)
      : 0
  const experienceYears =
    Number.isFinite(parsedExpYears) && parsedExpYears >= 0 ? parsedExpYears : 0

  return prisma.$transaction(async tx => {
    let trainerRole = await tx.role.findFirst({
      where: {
        OR: [{ name: 'TRAINER' }, { name: 'INSTRUCTOR' }, { panel: PanelType.TRAINER }],
        deletedAt: null
      }
    })

    if (!trainerRole) {
      trainerRole = await tx.role.create({
        data: {
          name: 'TRAINER',
          displayName: 'Pelatih / Instruktur',
          panel: PanelType.TRAINER,
          homePath: '/trainer',
          isSystem: true,
          isActive: true
        }
      })
    }

    const resolvedOrg = await resolveInstructorEngagementOrg(
      tx,
      payload,
      engagementTypeEnum
    )

    const user = await tx.user.create({
      data: {
        username: cleanUsername,
        email: cleanEmail,
        passwordHash,
        fullName,
        status:
          engagementStatusEnum === EngagementStatus.INACTIVE
            ? UserStatus.INACTIVE
            : UserStatus.ACTIVE,
        isActive: engagementStatusEnum === EngagementStatus.ACTIVE,
        createdById: currentUserId || null,
        updatedById: currentUserId || null,
        roles: {
          create: {
            roleId: trainerRole.id,
            assignedById: currentUserId || null
          }
        },
        profile: {
          create: {
            nik: cleanNik,
            phone: normalizePhoneForDb(payload.phone),
            birthPlace: payload.birthPlace?.trim() || null,
            birthDate: parseOptionalDate(payload.birthDate),
            gender: payload.gender || null,
            nationality: payload.nationality || 'Indonesia',
            maritalStatus: payload.maritalStatus || null,
            religion: payload.religion || null,
            provinceCode: payload.province || null,
            provinceName: payload.provinceName || null,
            regencyCode: payload.regency || null,
            regencyName: payload.regencyName || null,
            districtCode: payload.district || null,
            districtName: payload.districtName || null,
            villageCode: payload.village || null,
            villageName: payload.villageName || null,
            address: payload.address?.trim() || null,
            postalCode: payload.postalCode?.trim() || null,
            avatarUrl
          }
        }
      }
    })

    const uniqueExpertiseIds = Array.from(new Set(payload.expertiseIds || [])).filter(
      id => Number.isInteger(id) && id > 0
    )

    const validExpertises = uniqueExpertiseIds.length
      ? await tx.expertise.findMany({
        where: { id: { in: uniqueExpertiseIds }, deletedAt: null },
        select: { id: true }
      })
      : []

    const trainerProfile = await tx.trainerProfile.create({
      data: {
        userId: user.id,
        trainerCode,
        education: payload.education || null,
        institution: payload.institution?.trim() || null,
        major: payload.major?.trim() || null,
        graduationYear,
        position: payload.position?.trim() || null,
        experienceYears,
        specialization: payload.specialization?.trim() || null,
        bio: payload.bio?.trim() || null,
        description: payload.description?.trim() || null,
        isVerified: Boolean(payload.isVerified),
        engagementType: engagementTypeEnum,
        engagementStatus: engagementStatusEnum,
        vendorId: resolvedOrg.vendorId,
        organizationId: resolvedOrg.organizationId,
        organizationName: resolvedOrg.organizationName,
        engagementStartDate: startDate,
        engagementEndDate: endDate,
        expertises: validExpertises.length
          ? {
            create: validExpertises.map((exp, idx) => ({
              expertiseId: exp.id,
              isPrimary: idx === 0,
              assignedById: currentUserId || null
            }))
          }
          : undefined,
        documents:
          savedSlotDocs.length || savedAdditionalDocs.length
            ? {
              create: [...savedSlotDocs, ...savedAdditionalDocs].map(doc => ({
                documentType: doc.documentType,
                title: doc.title,
                fileUrl: doc.fileUrl,
                fileName: doc.fileName,
                fileSize: doc.fileSize,
                mimeType: doc.mimeType,
                status: TrainerDocumentStatus.NEW
              }))
            }
            : undefined
      }
    })

    await tx.activityLog.create({
      data: {
        userId: currentUserId || null,
        action: 'CREATE_INSTRUCTOR',
        auditAction: AuditAction.CREATE,
        module: 'INSTRUCTORS',
        description: `Menambahkan tenaga pelatih baru: ${fullName} (${trainerCode})`,
        targetType: 'TrainerProfile',
        targetId: trainerProfile.id,
        targetName: fullName
      }
    })

    return {
      id: trainerProfile.id,
      userId: user.id,
      trainerCode: trainerProfile.trainerCode
    }
  })
}

/* ============================================================
   UPDATE INSTRUCTOR (EDIT MODE)
============================================================ */

export async function updateInstructorService(
  prisma: PrismaClient,
  instructorId: string,
  payload: SaveInstructorPayload,
  currentUserId?: string | null
) {
  const cleanId = instructorId?.trim()

  if (!cleanId) {
    throw new InstructorServiceError('ID pelatih tidak valid.', 400)
  }

  const existing = await prisma.trainerProfile.findFirst({
    where: {
      OR: [{ id: cleanId }, { userId: cleanId }],
      user: { deletedAt: null }
    },
    include: {
      user: { include: { profile: true } },
      documents: true
    }
  })

  if (!existing) {
    throw new InstructorServiceError('Data pelatih tidak ditemukan.', 404)
  }

  const fullName = payload.fullName?.trim()
  if (!fullName || fullName.length < 3) {
    throw new InstructorServiceError('Nama lengkap pelatih minimal 3 karakter.', 400)
  }

  const cleanNik = payload.nik?.replace(/\D/g, '') || null
  if (cleanNik) {
    if (cleanNik.length !== 16) {
      throw new InstructorServiceError('NIK harus terdiri dari 16 digit.', 400)
    }
    const nikConflict = await prisma.profile.findFirst({
      where: {
        nik: cleanNik,
        NOT: { userId: existing.userId }
      },
      select: { id: true }
    })
    if (nikConflict) {
      throw new InstructorServiceError('NIK sudah digunakan oleh pengguna lain.', 409)
    }
  }

  const engagementTypeEnum = toEngagementTypeEnum(payload.engagementType)
  const engagementStatusEnum = toEngagementStatusEnum(payload.status)
  const startDate =
    engagementTypeEnum === EngagementType.UNATTACHED
      ? null
      : parseOptionalDate(payload.startDate)
  const endDate =
    engagementTypeEnum === EngagementType.CONTRACT
      ? parseOptionalDate(payload.endDate)
      : null

  if (engagementTypeEnum === EngagementType.CONTRACT && (!startDate || !endDate)) {
    throw new InstructorServiceError(
      'Tanggal mulai dan berakhir wajib diisi untuk keterikatan kontrak.',
      400
    )
  }

  if (startDate && endDate && endDate < startDate) {
    throw new InstructorServiceError(
      'Tanggal berakhir tidak boleh sebelum tanggal mulai.',
      400
    )
  }

  let avatarUrl =
    payload.avatarUrl ||
    existing.user.profile?.avatarUrl ||
    '/images/avatars/default.png'

  if (payload.avatarDataUrl?.startsWith('data:image/')) {
    avatarUrl = await saveBase64Avatar(payload.avatarDataUrl)
  }

  const newSlotDocs: {
    documentType: TrainerDocumentType
    title: string
    fileUrl: string
    fileName: string
    fileSize: number
    mimeType: string
  }[] = []

  if (payload.slotFiles) {
    for (const key of ['ktp', 'ijazah', 'kompetensi', 'pelatihan'] as FormDocumentKey[]) {
      const file = payload.slotFiles[key]
      if (file) {
        const stored = await saveDocumentFile(file, key)
        newSlotDocs.push({
          documentType: DOC_KEY_TO_ENUM[key],
          title: DOC_TITLES[key],
          ...stored
        })
      }
    }
  }

  const newAdditionalDocs: {
    documentType: TrainerDocumentType
    title: string
    fileUrl: string
    fileName: string
    fileSize: number
    mimeType: string
  }[] = []

  if (payload.additionalFiles?.length) {
    for (const file of payload.additionalFiles) {
      const stored = await saveDocumentFile(file, 'additional')
      newAdditionalDocs.push({
        documentType: TrainerDocumentType.ADDITIONAL,
        title: 'Dokumen Pendukung',
        ...stored
      })
    }
  }

  const graduationYear = payload.graduationYear ? Number(payload.graduationYear) : null
  const experienceYears = payload.experienceYears ? Number(payload.experienceYears) : 0

  const cleanEmail = payload.email !== undefined ? payload.email?.trim().toLowerCase() || null : undefined

  if (cleanEmail) {
    const emailConflict = await prisma.user.findFirst({
      where: {
        email: cleanEmail,
        NOT: { id: existing.userId }
      },
      select: { id: true }
    })

    if (emailConflict) {
      throw new InstructorServiceError('Email sudah digunakan oleh pengguna lain.', 409)
    }
  }

  await prisma.$transaction(async tx => {
    const resolvedOrg = await resolveInstructorEngagementOrg(
      tx,
      payload,
      engagementTypeEnum
    )

    await tx.user.update({
      where: { id: existing.userId },
      data: {
        fullName,
        ...(cleanEmail !== undefined ? { email: cleanEmail } : {}),
        status:
          engagementStatusEnum === EngagementStatus.INACTIVE
            ? UserStatus.INACTIVE
            : UserStatus.ACTIVE,
        isActive: engagementStatusEnum === EngagementStatus.ACTIVE,
        updatedById: currentUserId || null
      }
    })

    await tx.profile.upsert({
      where: { userId: existing.userId },
      update: {
        nik: cleanNik,
        phone: normalizePhoneForDb(payload.phone),
        birthPlace: payload.birthPlace?.trim() || null,
        birthDate: parseOptionalDate(payload.birthDate),
        gender: payload.gender || null,
        nationality: payload.nationality || 'Indonesia',
        maritalStatus: payload.maritalStatus || null,
        religion: payload.religion || null,
        provinceCode: payload.province || null,
        provinceName: payload.provinceName || null,
        regencyCode: payload.regency || null,
        regencyName: payload.regencyName || null,
        districtCode: payload.district || null,
        districtName: payload.districtName || null,
        villageCode: payload.village || null,
        villageName: payload.villageName || null,
        address: payload.address?.trim() || null,
        postalCode: payload.postalCode?.trim() || null,
        avatarUrl
      },
      create: {
        userId: existing.userId,
        nik: cleanNik,
        phone: normalizePhoneForDb(payload.phone),
        birthPlace: payload.birthPlace?.trim() || null,
        birthDate: parseOptionalDate(payload.birthDate),
        gender: payload.gender || null,
        nationality: payload.nationality || 'Indonesia',
        maritalStatus: payload.maritalStatus || null,
        religion: payload.religion || null,
        provinceCode: payload.province || null,
        provinceName: payload.provinceName || null,
        regencyCode: payload.regency || null,
        regencyName: payload.regencyName || null,
        districtCode: payload.district || null,
        districtName: payload.districtName || null,
        villageCode: payload.village || null,
        villageName: payload.villageName || null,
        address: payload.address?.trim() || null,
        postalCode: payload.postalCode?.trim() || null,
        avatarUrl
      }
    })

    await tx.trainerProfile.update({
      where: { id: existing.id },
      data: {
        education: payload.education || null,
        institution: payload.institution?.trim() || null,
        major: payload.major?.trim() || null,
        graduationYear: Number.isFinite(graduationYear) ? graduationYear : null,
        position: payload.position?.trim() || null,
        experienceYears: Number.isFinite(experienceYears) ? experienceYears : 0,
        specialization: payload.specialization?.trim() || null,
        bio: payload.bio?.trim() || null,
        description: payload.description?.trim() || null,
        ...(typeof payload.isVerified === 'boolean'
          ? { isVerified: payload.isVerified }
          : {}),
        engagementType: engagementTypeEnum,
        engagementStatus: engagementStatusEnum,
        vendorId: resolvedOrg.vendorId,
        organizationId: resolvedOrg.organizationId,
        organizationName: resolvedOrg.organizationName,
        engagementStartDate: startDate,
        engagementEndDate: endDate
      }
    })

    const uniqueExpertiseIds = Array.from(new Set(payload.expertiseIds || [])).filter(
      id => Number.isInteger(id) && id > 0
    )

    await tx.trainerExpertise.deleteMany({
      where: { trainerProfileId: existing.id }
    })

    if (uniqueExpertiseIds.length) {
      const validExpertises = await tx.expertise.findMany({
        where: { id: { in: uniqueExpertiseIds }, deletedAt: null },
        select: { id: true }
      })

      if (validExpertises.length) {
        await tx.trainerExpertise.createMany({
          data: validExpertises.map((exp, idx) => ({
            trainerProfileId: existing.id,
            expertiseId: exp.id,
            isPrimary: idx === 0,
            assignedById: currentUserId || null
          }))
        })
      }
    }

    const retainedTypes = (payload.retainedSlotKeys || []).map(k => DOC_KEY_TO_ENUM[k])
    const uploadedTypes = newSlotDocs.map(d => d.documentType)

    if (Array.isArray(payload.retainedSlotKeys) || uploadedTypes.length > 0) {
      await tx.trainerDocument.deleteMany({
        where: {
          trainerProfileId: existing.id,
          documentType: { not: TrainerDocumentType.ADDITIONAL },
          OR: [
            ...(Array.isArray(payload.retainedSlotKeys)
              ? [{ documentType: { notIn: retainedTypes } }]
              : []),
            ...(uploadedTypes.length ? [{ documentType: { in: uploadedTypes } }] : [])
          ]
        }
      })
    }

    if (Array.isArray(payload.retainedAdditionalIds)) {
      await tx.trainerDocument.deleteMany({
        where: {
          trainerProfileId: existing.id,
          documentType: TrainerDocumentType.ADDITIONAL,
          ...(payload.retainedAdditionalIds.length
            ? { id: { notIn: payload.retainedAdditionalIds } }
            : {})
        }
      })
    }

    if (newSlotDocs.length || newAdditionalDocs.length) {
      await tx.trainerDocument.createMany({
        data: [...newSlotDocs, ...newAdditionalDocs].map(doc => ({
          trainerProfileId: existing.id,
          documentType: doc.documentType,
          title: doc.title,
          fileUrl: doc.fileUrl,
          fileName: doc.fileName,
          fileSize: doc.fileSize,
          mimeType: doc.mimeType,
          status: TrainerDocumentStatus.NEW
        }))
      })
    }

    await tx.activityLog.create({
      data: {
        userId: currentUserId || null,
        action: 'UPDATE_INSTRUCTOR',
        auditAction: AuditAction.UPDATE,
        module: 'INSTRUCTORS',
        description: `Memperbarui data tenaga pelatih: ${fullName} (${existing.trainerCode || existing.id})`,
        targetType: 'TrainerProfile',
        targetId: existing.id,
        targetName: fullName
      }
    })
  })

  return {
    id: existing.id,
    userId: existing.userId
  }
}

/* ============================================================
   CARD QUICK ACTIONS (FAVORITE, EXPERTISE, STATUS, SOFT DELETE)
============================================================ */

export async function toggleInstructorFavoriteService(
  prisma: PrismaClient,
  userId: string,
  trainerProfileId: string
): Promise<{ isFavorite: boolean }> {
  const existing = await prisma.trainerFavorite.findUnique({
    where: {
      userId_trainerProfileId: {
        userId,
        trainerProfileId
      }
    }
  })

  if (existing) {
    await prisma.trainerFavorite.delete({
      where: {
        userId_trainerProfileId: {
          userId,
          trainerProfileId
        }
      }
    })
    return { isFavorite: false }
  }

  await prisma.trainerFavorite.create({
    data: {
      userId,
      trainerProfileId
    }
  })

  return { isFavorite: true }
}

export async function updateInstructorExpertisesService(
  prisma: PrismaClient,
  trainerProfileId: string,
  expertiseIds: number[],
  assignedById?: string | null
) {
  const uniqueIds = Array.from(new Set(expertiseIds))

  await prisma.$transaction(async tx => {
    await tx.trainerExpertise.deleteMany({
      where: { trainerProfileId }
    })

    if (uniqueIds.length > 0) {
      await tx.trainerExpertise.createMany({
        data: uniqueIds.map((expertiseId, idx) => ({
          trainerProfileId,
          expertiseId,
          isPrimary: idx === 0,
          assignedById: assignedById ?? null
        }))
      })
    }
  })
}

export async function updateInstructorStatusService(
  prisma: PrismaClient,
  trainerProfileId: string,
  nextStatus: 'active' | 'inactive'
) {
  const engagementStatus =
    nextStatus === 'active' ? EngagementStatus.ACTIVE : EngagementStatus.INACTIVE
  const isActive = nextStatus === 'active'

  return prisma.trainerProfile.update({
    where: { id: trainerProfileId },
    data: {
      engagementStatus,
      user: {
        update: {
          isActive,
          status: isActive ? UserStatus.ACTIVE : UserStatus.INACTIVE
        }
      }
    },
    select: { id: true, userId: true, engagementStatus: true }
  })
}

export async function deleteInstructorService(
  prisma: PrismaClient,
  trainerProfileId: string,
  deletedById?: string | null
) {
  const cleanId = trainerProfileId?.trim()
  if (!cleanId) {
    throw new InstructorServiceError('ID pelatih tidak valid.', 400)
  }

  return prisma.$transaction(async tx => {
    const profile = await tx.trainerProfile.findFirst({
      where: {
        OR: [{ id: cleanId }, { userId: cleanId }],
        user: { deletedAt: null }
      },
      include: {
        user: { select: { id: true, fullName: true } }
      }
    })

    if (!profile) {
      throw new InstructorServiceError('Data pelatih tidak ditemukan.', 404)
    }

    await tx.trainerProfile.update({
      where: { id: profile.id },
      data: {
        engagementStatus: EngagementStatus.ENDED
      }
    })

    await tx.user.update({
      where: { id: profile.userId },
      data: {
        deletedAt: new Date(),
        deletedById: deletedById ?? null,
        updatedById: deletedById ?? null,
        isActive: false,
        status: UserStatus.INACTIVE
      }
    })

    await tx.activityLog.create({
      data: {
        userId: deletedById ?? null,
        action: 'DELETE_INSTRUCTOR',
        auditAction: AuditAction.DELETE,
        module: 'INSTRUCTORS',
        description: `Menghapus tenaga pelatih: ${profile.user.fullName} (${profile.trainerCode || profile.id})`,
        targetType: 'TrainerProfile',
        targetId: profile.id,
        targetName: profile.user.fullName
      }
    })

    return {
      id: profile.id,
      userId: profile.userId
    }
  })
}
