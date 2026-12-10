import {
  EngagementStatus,
  EngagementType,
  PanelType,
  TrainerDocumentStatus,
  TrainerDocumentType,
  UserStatus,
  type PrismaClient
} from '@/generated/prisma/client'
import bcrypt from 'bcryptjs'

import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'

export type FormEngagementType = 'permanent' | 'contract' | 'unattached'
export type FormEngagementStatus = 'active' | 'inactive' | 'ended'
export type FormDocumentKey = 'ktp' | 'ijazah' | 'kompetensi' | 'pelatihan'

export type InstructorFormOptionsDTO = {
  expertises: { id: number; name: string; color: string }[]
  organizations: { id: number; name: string; type: string; city: string }[]
}

export type ExistingDocumentDTO = {
  id: string
  publicId: string
  key: FormDocumentKey | 'additional'
  title: string
  description: string
  fileUrl: string
  fileName: string
  fileSize: number
  mimeType: string
  status: 'new' | 'verified' | 'rejected'
  rejectionReason?: string | null
}

export type InstructorFormInitialDataDTO = {
  id: string
  userId: string
  trainerCode: string | null
  avatarUrl: string
  username: string
  email: string
  hasNik: boolean
  maskedNik: string
  fullName: string
  birthPlace: string
  birthDate: string | null
  gender: string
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
  expertiseIds: number[]
  engagementType: FormEngagementType
  organizationId: number | null
  startDate: string | null
  endDate: string | null
  status: FormEngagementStatus
  documents: ExistingDocumentDTO[]
}

export class InstructorFormServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'InstructorFormServiceError'
    this.statusCode = statusCode
  }
}

function mapDbEngagementTypeToForm(val: EngagementType): FormEngagementType {
  if (val === EngagementType.CONTRACT) return 'contract'
  if (val === EngagementType.UNATTACHED) return 'unattached'
  return 'permanent'
}

function mapFormEngagementTypeToDb(val?: string): EngagementType {
  if (val === 'contract') return EngagementType.CONTRACT
  if (val === 'unattached') return EngagementType.UNATTACHED
  return EngagementType.PERMANENT
}

function mapDbEngagementStatusToForm(val: EngagementStatus): FormEngagementStatus {
  if (val === EngagementStatus.INACTIVE) return 'inactive'
  if (val === EngagementStatus.ENDED) return 'ended'
  return 'active'
}

function mapFormEngagementStatusToDb(val?: string): EngagementStatus {
  if (val === 'inactive') return EngagementStatus.INACTIVE
  if (val === 'ended') return EngagementStatus.ENDED
  return EngagementStatus.ACTIVE
}

function mapDbDocTypeToKey(val: TrainerDocumentType): FormDocumentKey | 'additional' {
  switch (val) {
    case TrainerDocumentType.KTP:
      return 'ktp'
    case TrainerDocumentType.IJAZAH:
      return 'ijazah'
    case TrainerDocumentType.KOMPETENSI:
      return 'kompetensi'
    case TrainerDocumentType.PELATIHAN:
      return 'pelatihan'
    default:
      return 'additional'
  }
}

function mapFormKeyToDbDocType(key: string): TrainerDocumentType {
  switch (key) {
    case 'ktp':
      return TrainerDocumentType.KTP
    case 'ijazah':
      return TrainerDocumentType.IJAZAH
    case 'kompetensi':
      return TrainerDocumentType.KOMPETENSI
    case 'pelatihan':
      return TrainerDocumentType.PELATIHAN
    default:
      return TrainerDocumentType.ADDITIONAL
  }
}

function mapDbDocStatus(val: TrainerDocumentStatus): 'new' | 'verified' | 'rejected' {
  if (val === TrainerDocumentStatus.VERIFIED) return 'verified'
  if (val === TrainerDocumentStatus.REJECTED) return 'rejected'
  return 'new'
}

function maskNikValue(nik?: string | null): string {
  if (!nik) return ''
  if (nik.length < 8) return '••••••••'
  return `${nik.slice(0, 4)}••••••••${nik.slice(-4)}`
}

async function saveDataUrlToDisk(dataUrl: string, folder: string): Promise<string> {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/)
  if (!match) {
    return dataUrl
  }

  const mime = match[1]
  const base64Data = match[2]
  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg'
  const buffer = Buffer.from(base64Data, 'base64')

  const relDir = path.posix.join('/uploads', folder)
  const absDir = path.join(process.cwd(), 'public', 'uploads', folder)
  await fs.mkdir(absDir, { recursive: true })

  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`
  await fs.writeFile(path.join(absDir, filename), buffer)

  return path.posix.join(relDir, filename)
}

async function saveUploadedFileToDisk(
  file: File,
  folder: string
): Promise<{ fileUrl: string; fileName: string; fileSize: number; mimeType: string }> {
  const arrayBuffer = await file.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)

  const ext = path.extname(file.name) || '.bin'
  const safeBase = path
    .basename(file.name, ext)
    .replace(/[^a-zA-Z0-9-_]/g, '_')
    .slice(0, 50)

  const relDir = path.posix.join('/uploads', folder)
  const absDir = path.join(process.cwd(), 'public', 'uploads', folder)
  await fs.mkdir(absDir, { recursive: true })

  const storedName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase}${ext}`
  await fs.writeFile(path.join(absDir, storedName), buffer)

  return {
    fileUrl: path.posix.join(relDir, storedName),
    fileName: file.name,
    fileSize: buffer.length,
    mimeType: file.type || 'application/octet-stream'
  }
}

export async function checkInstructorUsernameService(
  prisma: PrismaClient,
  rawUsername: string,
  excludeUserId?: string
): Promise<{ available: boolean; message: string }> {
  const username = rawUsername.trim().toLowerCase()

  if (!username) {
    return { available: false, message: 'Username wajib diisi.' }
  }
  if (username.length < 4) {
    return { available: false, message: 'Username minimal 4 karakter.' }
  }
  if (username.length > 20) {
    return { available: false, message: 'Username maksimal 20 karakter.' }
  }
  if (!/^[a-z0-9._]+$/.test(username)) {
    return {
      available: false,
      message: 'Username hanya boleh berisi huruf kecil, angka, titik, dan underscore.'
    }
  }

  const reserved = ['admin', 'administrator', 'diskop', 'pelatih', 'instruktur', 'system']
  if (reserved.includes(username)) {
    return {
      available: false,
      message: 'Username sudah digunakan atau dicadangkan sistem.'
    }
  }

  const existing = await prisma.user.findFirst({
    where: {
      username,
      ...(excludeUserId ? { id: { not: excludeUserId } } : {})
    },
    select: { id: true }
  })

  if (existing) {
    return {
      available: false,
      message: 'Username sudah digunakan. Silakan pilih username lain.'
    }
  }

  return {
    available: true,
    message: 'Username tersedia dan dapat digunakan.'
  }
}

export async function getInstructorFormOptionsService(
  prisma: PrismaClient
): Promise<InstructorFormOptionsDTO> {
  const [expertises, organizations] = await Promise.all([
    prisma.expertise.findMany({
      where: { isActive: true, deletedAt: null },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, color: true }
    }),
    prisma.organization.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, type: true, city: true }
    })
  ])

  return {
    expertises,
    organizations: organizations.map(org => ({
      id: org.id,
      name: org.name,
      type: org.type || 'Organisasi',
      city: org.city || 'Banjarbaru'
    }))
  }
}

export async function getInstructorFormDataService(
  prisma: PrismaClient,
  instructorId: string
): Promise<InstructorFormInitialDataDTO> {
  const includeConfig = {
    user: {
      include: {
        profile: true
      }
    },
    expertises: {
      select: { expertiseId: true }
    },
    documents: {
      orderBy: { createdAt: 'asc' as const }
    }
  }

  const profile =
    (await prisma.trainerProfile.findFirst({
      where: { id: instructorId, user: { deletedAt: null } },
      include: includeConfig
    })) ??
    (await prisma.trainerProfile.findFirst({
      where: { userId: instructorId, user: { deletedAt: null } },
      include: includeConfig
    }))

  if (!profile) {
    throw new InstructorFormServiceError('Data pelatih tidak ditemukan.', 404)
  }

  const userProfile = profile.user.profile

  return {
    id: profile.id,
    userId: profile.user.id,
    trainerCode: profile.trainerCode,
    avatarUrl: userProfile?.avatarUrl || '/images/avatars/default.png',
    username: profile.user.username || '',
    email: profile.user.email || '',
    hasNik: Boolean(userProfile?.nik),
    maskedNik: maskNikValue(userProfile?.nik),
    fullName: profile.user.fullName,
    birthPlace: userProfile?.birthPlace || '',
    birthDate: userProfile?.birthDate
      ? userProfile.birthDate.toISOString().slice(0, 10)
      : null,
    gender: userProfile?.gender || '',
    phone: userProfile?.phone || '',
    address: userProfile?.address || '',
    province: userProfile?.provinceCode || '',
    provinceName: userProfile?.provinceName || '',
    regency: userProfile?.regencyCode || '',
    regencyName: userProfile?.regencyName || '',
    district: userProfile?.districtCode || '',
    districtName: userProfile?.districtName || '',
    village: userProfile?.villageCode || '',
    villageName: userProfile?.villageName || '',
    postalCode: userProfile?.postalCode || '',
    education: profile.education || '',
    institution: profile.institution || '',
    major: profile.major || '',
    graduationYear: profile.graduationYear ? String(profile.graduationYear) : '',
    position: profile.position || '',
    experienceYears:
      profile.experienceYears !== null && profile.experienceYears !== undefined
        ? String(profile.experienceYears)
        : '',
    specialization: profile.specialization || '',
    expertiseIds: profile.expertises.map(e => e.expertiseId),
    engagementType: mapDbEngagementTypeToForm(profile.engagementType),
    organizationId: profile.organizationId ?? null,
    startDate: profile.engagementStartDate
      ? profile.engagementStartDate.toISOString().slice(0, 10)
      : null,
    endDate: profile.engagementEndDate
      ? profile.engagementEndDate.toISOString().slice(0, 10)
      : null,
    status: mapDbEngagementStatusToForm(profile.engagementStatus),
    documents: profile.documents.map(doc => ({
      id: doc.id,
      publicId: doc.publicId,
      key: mapDbDocTypeToKey(doc.documentType),
      title: doc.title,
      description: doc.description || '',
      fileUrl: doc.fileUrl,
      fileName: doc.fileName,
      fileSize: doc.fileSize,
      mimeType: doc.mimeType,
      status: mapDbDocStatus(doc.status),
      rejectionReason: doc.rejectionReason
    }))
  }
}

export type SaveInstructorPayload = {
  avatarDataUrl?: string | null
  username?: string
  email?: string
  password?: string
  passwordConfirmation?: string

  fullName: string
  nik?: string
  birthPlace?: string
  birthDate?: string | null
  gender?: string

  phone?: string
  address?: string
  province?: string
  provinceName?: string
  regency?: string
  regencyName?: string
  district?: string
  districtName?: string
  village?: string
  villageName?: string
  postalCode?: string

  education?: string
  institution?: string
  major?: string
  graduationYear?: string
  position?: string
  experienceYears?: string
  specialization?: string
  expertiseIds?: number[]

  engagementType?: FormEngagementType
  organizationId?: number | null
  startDate?: string | null
  endDate?: string | null
  status?: FormEngagementStatus

  removedDocumentIds?: string[]
  slotFiles?: Partial<Record<FormDocumentKey, File>>
  additionalFiles?: File[]
}

export async function createInstructorService(
  prisma: PrismaClient,
  payload: SaveInstructorPayload,
  actorUserId?: string | null
) {
  const fullName = payload.fullName?.trim()
  if (!fullName || fullName.length < 3) {
    throw new InstructorFormServiceError('Nama lengkap wajib diisi minimal 3 karakter.', 400)
  }

  const username = (payload.username || '').trim().toLowerCase()
  const usernameCheck = await checkInstructorUsernameService(prisma, username)
  if (!usernameCheck.available) {
    throw new InstructorFormServiceError(usernameCheck.message, 400)
  }

  const email = payload.email?.trim().toLowerCase() || null
  if (email) {
    const emailExists = await prisma.user.findFirst({
      where: { email },
      select: { id: true }
    })
    if (emailExists) {
      throw new InstructorFormServiceError('Email sudah terdaftar di sistem.', 400)
    }
  }

  const password = payload.password || ''
  if (password.length < 8) {
    throw new InstructorFormServiceError('Kata sandi minimal 8 karakter.', 400)
  }
  if (password !== payload.passwordConfirmation) {
    throw new InstructorFormServiceError('Konfirmasi kata sandi tidak cocok.', 400)
  }

  const cleanNik = payload.nik?.replace(/\D/g, '') || null
  if (cleanNik) {
    if (cleanNik.length !== 16) {
      throw new InstructorFormServiceError('NIK harus terdiri dari 16 digit.', 400)
    }
    const nikExists = await prisma.profile.findFirst({
      where: { nik: cleanNik },
      select: { id: true }
    })
    if (nikExists) {
      throw new InstructorFormServiceError('NIK sudah terdaftar pada akun lain.', 400)
    }
  }

  const engagementType = mapFormEngagementTypeToDb(payload.engagementType)
  const engagementStatus = mapFormEngagementStatusToDb(payload.status)

  if (engagementType === EngagementType.CONTRACT) {
    if (!payload.startDate || !payload.endDate) {
      throw new InstructorFormServiceError(
        'Tanggal mulai dan tanggal berakhir wajib diisi untuk kontrak.',
        400
      )
    }
  }

  let avatarUrl: string | null = null
  if (payload.avatarDataUrl && payload.avatarDataUrl.startsWith('data:image/')) {
    avatarUrl = await saveDataUrlToDisk(payload.avatarDataUrl, 'avatars')
  }

  const savedDocs: {
    documentType: TrainerDocumentType
    title: string
    fileUrl: string
    fileName: string
    fileSize: number
    mimeType: string
  }[] = []

  const slotTitleMap: Record<FormDocumentKey, string> = {
    ktp: 'KTP',
    ijazah: 'Ijazah Terakhir',
    kompetensi: 'Sertifikat Kompetensi',
    pelatihan: 'Sertifikat Pelatihan'
  }

  if (payload.slotFiles) {
    for (const [key, file] of Object.entries(payload.slotFiles) as [FormDocumentKey, File][]) {
      if (!file) continue
      const saved = await saveUploadedFileToDisk(file, 'trainer-documents')
      savedDocs.push({
        documentType: mapFormKeyToDbDocType(key),
        title: slotTitleMap[key] || 'Dokumen Pelatih',
        ...saved
      })
    }
  }

  if (payload.additionalFiles?.length) {
    for (const file of payload.additionalFiles) {
      const saved = await saveUploadedFileToDisk(file, 'trainer-documents')
      savedDocs.push({
        documentType: TrainerDocumentType.ADDITIONAL,
        title: 'Dokumen Pendukung',
        ...saved
      })
    }
  }

  const passwordHash = await bcrypt.hash(password, 10)
  const trainerCode = `TRN-${Date.now().toString().slice(-6)}`

  const trainerRole = await prisma.role.findFirst({
    where: {
      OR: [{ name: 'trainer' }, { name: 'instructor' }, { panel: PanelType.TRAINER }],
      isActive: true,
      deletedAt: null
    },
    select: { id: true }
  })

  const organizationRecord =
    engagementType !== EngagementType.UNATTACHED && payload.organizationId
      ? await prisma.organization.findUnique({
        where: { id: Number(payload.organizationId) },
        select: { id: true, name: true }
      })
      : null

  const expertiseIds = Array.from(new Set((payload.expertiseIds ?? []).map(Number)))

  const created = await prisma.$transaction(async tx => {
    const user = await tx.user.create({
      data: {
        username,
        email,
        fullName,
        passwordHash,
        status: UserStatus.ACTIVE,
        isActive: true,
        createdById: actorUserId || null,
        ...(trainerRole
          ? {
            roles: {
              create: {
                roleId: trainerRole.id,
                assignedById: actorUserId || null
              }
            }
          }
          : {}),
        profile: {
          create: {
            nik: cleanNik,
            phone: payload.phone || null,
            birthPlace: payload.birthPlace || null,
            birthDate: payload.birthDate ? new Date(payload.birthDate) : null,
            gender: payload.gender || null,
            address: payload.address || null,
            provinceCode: payload.province || null,
            provinceName: payload.provinceName || null,
            regencyCode: payload.regency || null,
            regencyName: payload.regencyName || null,
            districtCode: payload.district || null,
            districtName: payload.districtName || null,
            villageCode: payload.village || null,
            villageName: payload.villageName || null,
            postalCode: payload.postalCode || null,
            avatarUrl
          }
        }
      }
    })

    const trainerProfile = await tx.trainerProfile.create({
      data: {
        userId: user.id,
        trainerCode,
        education: payload.education || null,
        institution: payload.institution || null,
        major: payload.major || null,
        graduationYear: payload.graduationYear ? Number(payload.graduationYear) : null,
        position: payload.position || null,
        experienceYears: payload.experienceYears ? Number(payload.experienceYears) : 0,
        specialization: payload.specialization || null,
        engagementType,
        organizationId: organizationRecord?.id ?? null,
        organizationName: organizationRecord?.name ?? null,
        engagementStartDate:
          engagementType !== EngagementType.UNATTACHED && payload.startDate
            ? new Date(payload.startDate)
            : null,
        engagementEndDate:
          engagementType === EngagementType.CONTRACT && payload.endDate
            ? new Date(payload.endDate)
            : null,
        engagementStatus,
        ...(expertiseIds.length > 0
          ? {
            expertises: {
              create: expertiseIds.map((expertiseId, idx) => ({
                expertiseId,
                isPrimary: idx === 0,
                assignedById: actorUserId || null
              }))
            }
          }
          : {}),
        ...(savedDocs.length > 0
          ? {
            documents: {
              create: savedDocs.map(doc => ({
                documentType: doc.documentType,
                title: doc.title,
                fileUrl: doc.fileUrl,
                fileName: doc.fileName,
                fileSize: doc.fileSize,
                mimeType: doc.mimeType,
                status: TrainerDocumentStatus.NEW
              }))
            }
          }
          : {})
      }
    })

    return {
      id: trainerProfile.id,
      userId: user.id
    }
  })

  return created
}

export async function updateInstructorService(
  prisma: PrismaClient,
  instructorId: string,
  payload: SaveInstructorPayload,
  actorUserId?: string | null
) {
  const existingProfile =
    (await prisma.trainerProfile.findFirst({
      where: { id: instructorId, user: { deletedAt: null } },
      include: { user: { include: { profile: true } } }
    })) ??
    (await prisma.trainerProfile.findFirst({
      where: { userId: instructorId, user: { deletedAt: null } },
      include: { user: { include: { profile: true } } }
    }))

  if (!existingProfile) {
    throw new InstructorFormServiceError('Data pelatih tidak ditemukan.', 404)
  }

  const fullName = payload.fullName?.trim()
  if (!fullName || fullName.length < 3) {
    throw new InstructorFormServiceError('Nama lengkap wajib diisi minimal 3 karakter.', 400)
  }

  // Pada mode edit: username & password tidak diubah di sini demi keamanan akun
  let avatarUrl = existingProfile.user.profile?.avatarUrl ?? null
  if (payload.avatarDataUrl && payload.avatarDataUrl.startsWith('data:image/')) {
    avatarUrl = await saveDataUrlToDisk(payload.avatarDataUrl, 'avatars')
  }

  const engagementType = mapFormEngagementTypeToDb(payload.engagementType)
  const engagementStatus = mapFormEngagementStatusToDb(payload.status)

  if (engagementType === EngagementType.CONTRACT) {
    if (!payload.startDate || !payload.endDate) {
      throw new InstructorFormServiceError(
        'Tanggal mulai dan tanggal berakhir wajib diisi untuk kontrak.',
        400
      )
    }
  }

  const organizationRecord =
    engagementType !== EngagementType.UNATTACHED && payload.organizationId
      ? await prisma.organization.findUnique({
        where: { id: Number(payload.organizationId) },
        select: { id: true, name: true }
      })
      : null

  const savedDocs: {
    documentType: TrainerDocumentType
    title: string
    fileUrl: string
    fileName: string
    fileSize: number
    mimeType: string
  }[] = []

  const slotTitleMap: Record<FormDocumentKey, string> = {
    ktp: 'KTP',
    ijazah: 'Ijazah Terakhir',
    kompetensi: 'Sertifikat Kompetensi',
    pelatihan: 'Sertifikat Pelatihan'
  }

  if (payload.slotFiles) {
    for (const [key, file] of Object.entries(payload.slotFiles) as [FormDocumentKey, File][]) {
      if (!file) continue
      const saved = await saveUploadedFileToDisk(file, 'trainer-documents')
      savedDocs.push({
        documentType: mapFormKeyToDbDocType(key),
        title: slotTitleMap[key] || 'Dokumen Pelatih',
        ...saved
      })
    }
  }

  if (payload.additionalFiles?.length) {
    for (const file of payload.additionalFiles) {
      const saved = await saveUploadedFileToDisk(file, 'trainer-documents')
      savedDocs.push({
        documentType: TrainerDocumentType.ADDITIONAL,
        title: 'Dokumen Pendukung',
        ...saved
      })
    }
  }

  const expertiseIds = Array.from(new Set((payload.expertiseIds ?? []).map(Number)))
  const removedDocIds = payload.removedDocumentIds ?? []

  await prisma.$transaction(async tx => {
    await tx.user.update({
      where: { id: existingProfile.userId },
      data: {
        fullName,
        updatedById: actorUserId || null
      }
    })

    await tx.profile.upsert({
      where: { userId: existingProfile.userId },
      create: {
        userId: existingProfile.userId,
        phone: payload.phone || null,
        birthPlace: payload.birthPlace || null,
        birthDate: payload.birthDate ? new Date(payload.birthDate) : null,
        gender: payload.gender || null,
        address: payload.address || null,
        provinceCode: payload.province || null,
        provinceName: payload.provinceName || null,
        regencyCode: payload.regency || null,
        regencyName: payload.regencyName || null,
        districtCode: payload.district || null,
        districtName: payload.districtName || null,
        villageCode: payload.village || null,
        villageName: payload.villageName || null,
        postalCode: payload.postalCode || null,
        avatarUrl
      },
      update: {
        phone: payload.phone || null,
        birthPlace: payload.birthPlace || null,
        birthDate: payload.birthDate ? new Date(payload.birthDate) : null,
        gender: payload.gender || null,
        address: payload.address || null,
        provinceCode: payload.province || null,
        provinceName: payload.provinceName || null,
        regencyCode: payload.regency || null,
        regencyName: payload.regencyName || null,
        districtCode: payload.district || null,
        districtName: payload.districtName || null,
        villageCode: payload.village || null,
        villageName: payload.villageName || null,
        postalCode: payload.postalCode || null,
        avatarUrl
      }
    })

    await tx.trainerProfile.update({
      where: { id: existingProfile.id },
      data: {
        education: payload.education || null,
        institution: payload.institution || null,
        major: payload.major || null,
        graduationYear: payload.graduationYear ? Number(payload.graduationYear) : null,
        position: payload.position || null,
        experienceYears: payload.experienceYears ? Number(payload.experienceYears) : 0,
        specialization: payload.specialization || null,
        engagementType,
        organizationId: organizationRecord?.id ?? null,
        organizationName: organizationRecord?.name ?? null,
        engagementStartDate:
          engagementType !== EngagementType.UNATTACHED && payload.startDate
            ? new Date(payload.startDate)
            : null,
        engagementEndDate:
          engagementType === EngagementType.CONTRACT && payload.endDate
            ? new Date(payload.endDate)
            : null,
        engagementStatus
      }
    })

    await tx.trainerExpertise.deleteMany({
      where: { trainerProfileId: existingProfile.id }
    })

    if (expertiseIds.length > 0) {
      await tx.trainerExpertise.createMany({
        data: expertiseIds.map((expertiseId, idx) => ({
          trainerProfileId: existingProfile.id,
          expertiseId,
          isPrimary: idx === 0,
          assignedById: actorUserId || null
        }))
      })
    }

    if (removedDocIds.length > 0) {
      await tx.trainerDocument.deleteMany({
        where: {
          trainerProfileId: existingProfile.id,
          id: { in: removedDocIds }
        }
      })
    }

    // Jika slot utama diunggah ulang, hapus versi slot lama agar tidak dobel
    const uploadedSlotTypes = savedDocs
      .filter(d => d.documentType !== TrainerDocumentType.ADDITIONAL)
      .map(d => d.documentType)

    if (uploadedSlotTypes.length > 0) {
      await tx.trainerDocument.deleteMany({
        where: {
          trainerProfileId: existingProfile.id,
          documentType: { in: uploadedSlotTypes }
        }
      })
    }

    if (savedDocs.length > 0) {
      await tx.trainerDocument.createMany({
        data: savedDocs.map(doc => ({
          trainerProfileId: existingProfile.id,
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
  })

  return { id: existingProfile.id }
}
