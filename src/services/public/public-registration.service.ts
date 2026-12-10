import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

import {
  AuditAction,
  DocumentVerificationStatus,
  ParticipantAttendanceStatus,
  RegistrationHistoryAction,
  RegistrationStatus,
  TrainingStatus
} from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'
import { NotificationService } from '@/services/notification.service'
import { isEnrollmentStillActive } from '@/services/participant/participantCatalog.service'

const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp'
])

const MAX_UPLOAD_FILE_BYTES = 5 * 1024 * 1024

export type ParsedRequirementItem = {
  id: string
  text: string
  kind: 'document' | 'check'
  docKey: 'ktp' | 'ijazah' | 'sertifikat' | 'additional' | null
  docLabel: string | null
  required: boolean
}

export type SavedParticipantDocDTO = {
  id: string
  docKey: 'ktp' | 'ijazah' | 'sertifikat' | 'additional'
  title: string
  fileName: string
  fileUrl: string
  fileSize: number
  mimeType: string
  verificationStatus: string
  uploadedAt: string
}

export type PublicRegistrationFieldKey =
  | 'fullName'
  | 'phone'
  | 'nik'
  | 'address'
  | 'education'
  | 'occupation'
  | 'businessName'

export type PublicRegistrationContextDTO = {
  isAuthenticated: boolean
  training: {
    id: string
    code: string
    slug: string
    title: string
    batchLabel: string | null
    shortDescription: string
    description: string | null
    categoryName: string | null
    vendorName: string | null
    level: string
    method: string
    status: TrainingStatus
    startDate: string | null
    endDate: string | null
    registrationStart: string | null
    registrationEnd: string | null
    registrationOpen: boolean
    waitingListEnabled: boolean
    quota: number
    registeredCount: number
    remainingQuota: number | null
    certificateEnabled: boolean
    coverUrl: string | null
    targetAudience: string | null
    benefits: string[]
    competencies: string[]
    requirements: string[]
    instructors: {
      id: string
      fullName: string
      isLead: boolean
      specialization: string | null
      institution: string | null
      avatarUrl: string | null
    }[]
    sessionsCount: number
    firstSessionLocation: string | null
  }
  eligibility: {
    canSubmit: boolean
    isOpen: boolean
    withinWindow: boolean
    isFull: boolean
    willWaitlist: boolean
    closedReason: string | null
  }
  parsedRequirements: ParsedRequirementItem[]
  actor: {
    id: string
    fullName: string
    email: string | null
    username: string | null
    roles: string[]
    roleBlockedReason: string | null
    portalHref: string | null
  } | null
  existingEnrollment: {
    registrationId: string | null
    registrationCode: string | null
    registrationStatus: RegistrationStatus | null
    attendanceStatus: ParticipantAttendanceStatus | null
    registeredAt: string | null
    rejectionReason: string | null
    isActive: boolean
  } | null
  otherActiveTraining: {
    id: string
    title: string
  } | null
  profileReadiness: {
    isProfileComplete: boolean
    completedItems: {
      key: string
      label: string
      value: string
    }[]
    missingFields: PublicRegistrationFieldKey[]
    values: {
      fullName: string
      phone: string
      nik: string
      birthPlace: string
      birthDate: string
      gender: string
      provinceCode: string
      provinceName: string
      regencyCode: string
      regencyName: string
      districtCode: string
      districtName: string
      villageCode: string
      villageName: string
      address: string
      postalCode: string
      education: string
      institution: string
      occupation: string
      businessName: string
      businessField: string
      motivation: string
    }
    savedDocuments: SavedParticipantDocDTO[]
  } | null
}

function toStr(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function toStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []

  return raw.map(item => String(item ?? '').trim()).filter(Boolean)
}

function parseTrainingRequirements(rawRequirements: string[]): ParsedRequirementItem[] {
  const seenDocKeys = new Set<string>()
  const items: ParsedRequirementItem[] = []

  rawRequirements.forEach((text, index) => {
    const lower = text.toLowerCase()
    let docKey: ParsedRequirementItem['docKey'] = null
    let docLabel: string | null = null

    if (/\b(ktp|nik|identitas|kartu tanda penduduk)\b/i.test(lower)) {
      docKey = 'ktp'
      docLabel = 'Scan / Foto KTP'
    } else if (/\b(ijazah|transkrip|surat keterangan lulus|skl)\b/i.test(lower)) {
      docKey = 'ijazah'
      docLabel = 'Scan Ijazah Terakhir'
    } else if (
      /\b(sertifikat|portofolio|piagam|surat keterangan usaha|sku|\bnib\b|surat tugas|rekomendasi)\b/i.test(lower)
    ) {
      docKey = 'sertifikat'
      docLabel = 'Dokumen / Sertifikat Pendukung'
    }

    if (docKey && !seenDocKeys.has(docKey)) {
      seenDocKeys.add(docKey)
      items.push({
        id: `req-${index}`,
        text,
        kind: 'document',
        docKey,
        docLabel,
        required: true
      })
    } else {
      items.push({
        id: `req-${index}`,
        text,
        kind: 'check',
        docKey: null,
        docLabel: null,
        required: true
      })
    }
  })

  // Pastikan KTP tersedia sebagai syarat identitas dasar bila belum terdeteksi dari daftar requirements
  if (!seenDocKeys.has('ktp')) {
    items.unshift({
      id: 'req-default-ktp',
      text: 'Melampirkan identitas diri (KTP) yang masih berlaku untuk verifikasi kepesertaan',
      kind: 'document',
      docKey: 'ktp',
      docLabel: 'Scan / Foto KTP',
      required: true
    })
  }

  return items
}

async function saveUploadedDocFile(
  userId: string,
  docKey: string,
  title: string,
  file: File
): Promise<{
  docKey: 'ktp' | 'ijazah' | 'sertifikat' | 'additional'
  title: string
  fileUrl: string
  fileName: string
  fileSize: number
  mimeType: string
}> {
  if (!ALLOWED_UPLOAD_MIME_TYPES.has(file.type)) {
    throw new Error(`Format file "${file.name}" tidak didukung. Gunakan PDF, JPG, PNG, atau WEBP.`)
  }

  if (file.size <= 0 || file.size > MAX_UPLOAD_FILE_BYTES) {
    throw new Error(`Ukuran file "${file.name}" harus maksimal 5 MB.`)
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const ext = path.extname(file.name) || (file.type === 'application/pdf' ? '.pdf' : '.jpg')
  const baseName = path
    .basename(file.name, ext)
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 40)

  const folder = `participant-documents/${userId}`
  const absDir = path.join(process.cwd(), 'public', 'uploads', folder)

  await fs.mkdir(absDir, { recursive: true })

  const storedName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${baseName || docKey}${ext}`

  await fs.writeFile(path.join(absDir, storedName), buffer)

  const normalizedKey: 'ktp' | 'ijazah' | 'sertifikat' | 'additional' =
    docKey === 'ktp' || docKey === 'ijazah' || docKey === 'sertifikat' ? docKey : 'additional'

  return {
    docKey: normalizedKey,
    title: title || file.name,
    fileUrl: path.posix.join('/uploads', folder, storedName),
    fileName: file.name,
    fileSize: buffer.length,
    mimeType: file.type || 'application/octet-stream'
  }
}

export const PublicRegistrationService = {
  async getRegistrationContext(
    slugOrId: string,
    userId?: string | null
  ): Promise<{
    success: boolean
    statusCode: number
    message: string
    data?: PublicRegistrationContextDTO
  }> {
    const cleanKey = decodeURIComponent(slugOrId).trim()

    if (!cleanKey) {
      return {
        success: false,
        statusCode: 400,
        message: 'Parameter pelatihan tidak valid.'
      }
    }

    const training = await prisma.training.findFirst({
      where: {
        deletedAt: null,
        isPublished: true,
        status: { not: TrainingStatus.DRAFT },
        OR: [{ slug: cleanKey }, { id: cleanKey }, { publicId: cleanKey }]
      },
      include: {
        category: { select: { id: true, name: true } },
        vendor: { select: { companyName: true } },
        instructors: {
          orderBy: [{ isLead: 'desc' }, { assignedAt: 'asc' }],
          include: {
            trainerProfile: {
              include: {
                user: {
                  select: {
                    fullName: true,
                    profile: { select: { avatarUrl: true } }
                  }
                }
              }
            }
          }
        },
        sessions: {
          orderBy: { sessionNumber: 'asc' },
          select: { id: true, location: true }
        },
        _count: {
          select: {
            participants: true
          }
        }
      }
    })

    if (!training) {
      return {
        success: false,
        statusCode: 404,
        message: 'Pelatihan tidak ditemukan atau belum dipublikasikan.'
      }
    }

    const activeRegCount = await prisma.trainingRegistration.count({
      where: {
        trainingId: training.id,
        registrationStatus: {
          notIn: [
            RegistrationStatus.CANCELLED,
            RegistrationStatus.REJECTED,
            RegistrationStatus.WAITLISTED
          ]
        }
      }
    })

    const registeredCount = Math.max(training._count.participants, activeRegCount)
    const remainingQuota =
      training.quota > 0 ? Math.max(training.quota - registeredCount, 0) : null
    const isFull = training.quota > 0 && registeredCount >= training.quota

    const now = new Date()
    const isOpen = training.registrationOpen && training.status === TrainingStatus.OPEN
    const startsOk = !training.registrationStart || now >= training.registrationStart
    const endsOk = !training.registrationEnd || now <= training.registrationEnd
    const withinWindow = startsOk && endsOk
    const willWaitlist = isFull && training.waitingListEnabled
    const canSubmit = isOpen && withinWindow && (!isFull || training.waitingListEnabled)

    let closedReason: string | null = null

    if (!isOpen) {
      closedReason =
        training.status === TrainingStatus.COMPLETED
          ? 'Pelatihan ini telah selesai dilaksanakan.'
          : 'Pendaftaran untuk pelatihan ini sedang ditutup.'
    } else if (!startsOk) {
      closedReason = 'Periode pendaftaran pelatihan ini belum dimulai.'
    } else if (!endsOk) {
      closedReason = 'Periode pendaftaran pelatihan ini telah berakhir.'
    } else if (isFull && !training.waitingListEnabled) {
      closedReason = 'Kuota peserta untuk pelatihan ini sudah penuh.'
    }

    const rawRequirements = toStringArray(training.requirements)
    const parsedRequirements = parseTrainingRequirements(rawRequirements)

    const trainingDto: PublicRegistrationContextDTO['training'] = {
      id: training.id,
      code: training.code,
      slug: training.slug,
      title: training.title,
      batchLabel: training.batchLabel,
      shortDescription: training.shortDescription,
      description: training.description,
      categoryName: training.category?.name ?? null,
      vendorName: training.vendor?.companyName ?? null,
      level: training.level,
      method: training.method,
      status: training.status,
      startDate: training.startDate ? training.startDate.toISOString() : null,
      endDate: training.endDate ? training.endDate.toISOString() : null,
      registrationStart: training.registrationStart
        ? training.registrationStart.toISOString()
        : null,
      registrationEnd: training.registrationEnd ? training.registrationEnd.toISOString() : null,
      registrationOpen: training.registrationOpen,
      waitingListEnabled: training.waitingListEnabled,
      quota: training.quota,
      registeredCount,
      remainingQuota,
      certificateEnabled: training.certificateEnabled,
      coverUrl: training.coverUrl,
      targetAudience: training.targetAudience,
      benefits: toStringArray(training.benefits),
      competencies: toStringArray(training.competencies),
      requirements: rawRequirements,
      instructors: training.instructors.map(inst => ({
        id: inst.id,
        fullName: inst.trainerProfile?.user?.fullName ?? 'Instruktur DISKOP',
        isLead: inst.isLead,
        specialization: inst.trainerProfile?.specialization ?? null,
        institution: inst.trainerProfile?.institution ?? null,
        avatarUrl: inst.trainerProfile?.user?.profile?.avatarUrl ?? null
      })),
      sessionsCount: training.sessions.length,
      firstSessionLocation: training.sessions.find(s => Boolean(s.location))?.location ?? null
    }

    const eligibilityDto: PublicRegistrationContextDTO['eligibility'] = {
      canSubmit,
      isOpen,
      withinWindow,
      isFull,
      willWaitlist,
      closedReason
    }

    if (!userId) {
      return {
        success: true,
        statusCode: 200,
        message: 'Informasi pendaftaran pelatihan berhasil dimuat.',
        data: {
          isAuthenticated: false,
          training: trainingDto,
          eligibility: eligibilityDto,
          parsedRequirements,
          actor: null,
          existingEnrollment: null,
          otherActiveTraining: null,
          profileReadiness: null
        }
      }
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        username: true,
        deletedAt: true,
        roles: {
          include: {
            role: {
              select: { name: true, panel: true }
            }
          }
        },
        profile: true,
        participantProfile: {
          include: {
            documents: {
              orderBy: { createdAt: 'desc' }
            }
          }
        },
        trainingParticipations: {
          include: {
            training: {
              select: { id: true, title: true, status: true }
            }
          }
        },
        trainingRegistrations: {
          orderBy: { registeredAt: 'desc' },
          include: {
            training: {
              select: { id: true, title: true, status: true }
            }
          }
        }
      }
    })

    if (!user || user.deletedAt) {
      return {
        success: true,
        statusCode: 200,
        message: 'Sesi pengguna tidak aktif.',
        data: {
          isAuthenticated: false,
          training: trainingDto,
          eligibility: eligibilityDto,
          parsedRequirements,
          actor: null,
          existingEnrollment: null,
          otherActiveTraining: null,
          profileReadiness: null
        }
      }
    }

    const roleCodes = user.roles.map(r => String(r.role.panel || r.role.name).toUpperCase())
    const isAdminOrStaff = roleCodes.some(c => ['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(c))
    const isTrainerOnly =
      roleCodes.includes('TRAINER') &&
      !roleCodes.some(c => ['PARTICIPANT', 'USER'].includes(c))

    let roleBlockedReason: string | null = null
    let portalHref: string | null = null

    if (isAdminOrStaff && !roleCodes.includes('PARTICIPANT')) {
      roleBlockedReason =
        'Akun Admin/Pegawai tidak digunakan untuk mendaftar sebagai peserta pelatihan.'
      portalHref = roleCodes.includes('STAFF') && !roleCodes.includes('ADMIN') ? '/staff' : '/admin'
    } else if (isTrainerOnly) {
      roleBlockedReason =
        'Akun Pelatih tidak dapat mendaftar sebagai peserta pelatihan.'
      portalHref = '/trainer'
    }

    const existingPartOnTraining = user.trainingParticipations.find(
      p => p.trainingId === training.id
    )
    const existingRegOnTraining = user.trainingRegistrations.find(
      r => r.trainingId === training.id
    )

    const isAlreadyActiveHere = Boolean(
      existingPartOnTraining ||
        (existingRegOnTraining &&
          existingRegOnTraining.registrationStatus !== RegistrationStatus.CANCELLED &&
          existingRegOnTraining.registrationStatus !== RegistrationStatus.REJECTED)
    )

    const existingEnrollment: PublicRegistrationContextDTO['existingEnrollment'] =
      existingRegOnTraining || existingPartOnTraining
        ? {
            registrationId: existingRegOnTraining?.id ?? null,
            registrationCode: existingRegOnTraining?.registrationCode ?? null,
            registrationStatus: existingRegOnTraining?.registrationStatus ?? null,
            attendanceStatus: existingPartOnTraining?.attendanceStatus ?? null,
            registeredAt: existingRegOnTraining?.registeredAt
              ? existingRegOnTraining.registeredAt.toISOString()
              : null,
            rejectionReason: existingRegOnTraining?.rejectionReason ?? null,
            isActive: isAlreadyActiveHere
          }
        : null

    // Cek pelatihan lain yang masih berjalan (kecuali pelatihan ini sendiri)
    const regByTraining = new Map(user.trainingRegistrations.map(r => [r.trainingId, r]))
    const partByTraining = new Map(user.trainingParticipations.map(p => [p.trainingId, p]))
    let otherActiveTraining: { id: string; title: string } | null = null

    for (const p of user.trainingParticipations) {
      if (p.trainingId === training.id) continue
      const reg = regByTraining.get(p.trainingId)

      if (
        isEnrollmentStillActive({
          trainingStatus: p.training.status,
          attendanceStatus: p.attendanceStatus,
          registrationStatus: reg?.registrationStatus ?? null
        })
      ) {
        otherActiveTraining = { id: p.training.id, title: p.training.title }
        break
      }
    }

    if (!otherActiveTraining) {
      for (const r of user.trainingRegistrations) {
        if (r.trainingId === training.id) continue
        const part = partByTraining.get(r.trainingId)

        if (
          isEnrollmentStillActive({
            trainingStatus: r.training.status,
            attendanceStatus: part?.attendanceStatus ?? null,
            registrationStatus: r.registrationStatus
          })
        ) {
          otherActiveTraining = { id: r.training.id, title: r.training.title }
          break
        }
      }
    }

    const p = user.profile
    const pp = user.participantProfile

    const values = {
      fullName: toStr(user.fullName),
      phone: toStr(p?.phone),
      nik: toStr(p?.nik),
      birthPlace: toStr(p?.birthPlace),
      birthDate: p?.birthDate ? p.birthDate.toISOString().slice(0, 10) : '',
      gender: toStr(p?.gender),
      provinceCode: toStr(p?.provinceCode),
      provinceName: toStr(p?.provinceName),
      regencyCode: toStr(p?.regencyCode),
      regencyName: toStr(p?.regencyName),
      districtCode: toStr(p?.districtCode),
      districtName: toStr(p?.districtName),
      villageCode: toStr(p?.villageCode),
      villageName: toStr(p?.villageName),
      address: toStr(p?.address),
      postalCode: toStr(p?.postalCode),
      education: toStr(pp?.education),
      institution: toStr(pp?.institution),
      occupation: toStr(pp?.occupation),
      businessName: toStr(pp?.businessName),
      businessField: toStr(pp?.businessField),
      motivation: toStr(pp?.motivation)
    }

    const fieldChecklist: {
      key: PublicRegistrationFieldKey
      label: string
      value: string
    }[] = [
      { key: 'fullName', label: 'Nama Lengkap', value: values.fullName },
      { key: 'phone', label: 'No. Handphone / WhatsApp', value: values.phone },
      { key: 'nik', label: 'NIK', value: values.nik },
      {
        key: 'address',
        label: 'Alamat & Domisili',
        value: [values.address, values.regencyName || values.provinceName]
          .filter(Boolean)
          .join(', ')
      },
      { key: 'education', label: 'Pendidikan Terakhir', value: values.education },
      {
        key: 'occupation',
        label: 'Status / Pekerjaan',
        value: values.businessName
          ? `${values.occupation || 'Pelaku Usaha'} (${values.businessName})`
          : values.occupation
      }
    ]

    const completedItems: { key: string; label: string; value: string }[] = []
    const missingFields: PublicRegistrationFieldKey[] = []

    if (user.email) {
      completedItems.push({ key: 'email', label: 'Email Akun', value: user.email })
    }

    for (const item of fieldChecklist) {
      if (item.value.trim().length > 0) {
        completedItems.push({ key: item.key, label: item.label, value: item.value })
      } else {
        missingFields.push(item.key)
      }
    }

    const savedDocuments: SavedParticipantDocDTO[] = (pp?.documents ?? []).map(doc => ({
      id: doc.id,
      docKey:
        doc.docKey === 'ktp' || doc.docKey === 'ijazah' || doc.docKey === 'sertifikat'
          ? doc.docKey
          : 'additional',
      title: doc.title,
      fileName: doc.fileName,
      fileUrl: doc.fileUrl,
      fileSize: doc.fileSize,
      mimeType: doc.mimeType,
      verificationStatus: doc.verificationStatus,
      uploadedAt: doc.createdAt.toISOString()
    }))

    return {
      success: true,
      statusCode: 200,
      message: 'Konteks pendaftaran pelatihan berhasil dimuat.',
      data: {
        isAuthenticated: true,
        training: trainingDto,
        eligibility: eligibilityDto,
        parsedRequirements,
        actor: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          username: user.username,
          roles: roleCodes,
          roleBlockedReason,
          portalHref
        },
        existingEnrollment,
        otherActiveTraining,
        profileReadiness: {
          isProfileComplete: missingFields.length === 0,
          completedItems,
          missingFields,
          values,
          savedDocuments
        }
      }
    }
  },

  async submitPublicRegistration(
    slugOrId: string,
    userId: string,
    input: {
      fullName?: string
      phone?: string
      nik?: string
      birthPlace?: string
      birthDate?: string
      gender?: string
      provinceCode?: string
      provinceName?: string
      regencyCode?: string
      regencyName?: string
      districtCode?: string
      districtName?: string
      villageCode?: string
      villageName?: string
      address?: string
      postalCode?: string
      education?: string
      institution?: string
      occupation?: string
      businessName?: string
      businessField?: string
      motivation?: string
      notes?: string
      acceptedRequirements?: boolean
      reusedDocIds?: string[]
      uploadedFiles?: { docKey: 'ktp' | 'ijazah' | 'sertifikat' | 'additional'; title: string; file: File }[]
    }
  ) {
    const contextRes = await this.getRegistrationContext(slugOrId, userId)

    if (!contextRes.success || !contextRes.data) {
      return {
        success: false as const,
        statusCode: contextRes.statusCode,
        message: contextRes.message
      }
    }

    const ctx = contextRes.data

    if (!ctx.isAuthenticated || !ctx.actor || !ctx.profileReadiness) {
      return {
        success: false as const,
        statusCode: 401,
        message: 'Silakan login dengan akun peserta terlebih dahulu.'
      }
    }

    if (ctx.actor.roleBlockedReason) {
      return {
        success: false as const,
        statusCode: 403,
        message: ctx.actor.roleBlockedReason
      }
    }

    if (!ctx.eligibility.canSubmit) {
      return {
        success: false as const,
        statusCode: 400,
        message: ctx.eligibility.closedReason || 'Pendaftaran untuk pelatihan ini tidak tersedia.'
      }
    }

    if (ctx.existingEnrollment?.isActive) {
      return {
        success: false as const,
        statusCode: 409,
        message: 'Anda sudah terdaftar pada pelatihan ini.'
      }
    }

    if (ctx.otherActiveTraining) {
      return {
        success: false as const,
        statusCode: 409,
        message: `Selesaikan terlebih dahulu pelatihan yang sedang berjalan (${ctx.otherActiveTraining.title}) sebelum mendaftar pelatihan baru.`
      }
    }

    if (!input.acceptedRequirements) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Harap menyetujui syarat dan ketentuan persyaratan pelatihan terlebih dahulu.'
      }
    }

    // Gabungkan data profil yang sudah ada dengan input baru tanpa menimpa data lama menjadi kosong
    const current = ctx.profileReadiness.values
    const finalFullName = toStr(input.fullName) || current.fullName
    const finalPhone = toStr(input.phone) || current.phone
    const finalNik = toStr(input.nik) || current.nik
    const finalAddress = toStr(input.address) || current.address
    const finalEducation = toStr(input.education) || current.education
    const finalOccupation = toStr(input.occupation) || current.occupation

    if (finalFullName.length < 2) {
      return { success: false as const, statusCode: 400, message: 'Nama lengkap wajib diisi.' }
    }
    if (!finalPhone) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Nomor HP / WhatsApp wajib dilengkapi.'
      }
    }
    if (!finalNik || !/^\d{16}$/.test(finalNik)) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'NIK wajib diisi 16 digit angka yang valid.'
      }
    }
    if (!finalAddress) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Alamat domisili wajib dilengkapi.'
      }
    }
    if (!finalEducation) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Pendidikan terakhir wajib dilengkapi.'
      }
    }
    if (!finalOccupation) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Status pekerjaan / usaha wajib dilengkapi.'
      }
    }

    // Cek konflik NIK jika diubah/baru diisi
    if (finalNik !== current.nik) {
      const nikOwner = await prisma.profile.findFirst({
        where: {
          nik: finalNik,
          userId: { not: userId }
        },
        select: { id: true }
      })

      if (nikOwner) {
        return {
          success: false as const,
          statusCode: 409,
          message: 'NIK tersebut sudah terdaftar pada akun lain.'
        }
      }
    }

    // Simpan file baru yang diunggah jika ada
    const uploadedSaved: Awaited<ReturnType<typeof saveUploadedDocFile>>[] = []

    if (input.uploadedFiles?.length) {
      for (const item of input.uploadedFiles) {
        const saved = await saveUploadedDocFile(userId, item.docKey, item.title, item.file)

        uploadedSaved.push(saved)
      }
    }

    // Tentukan dokumen profil yang digunakan (reused + newly uploaded)
    const savedById = new Map(ctx.profileReadiness.savedDocuments.map(d => [d.id, d]))
    const savedByKey = new Map<string, SavedParticipantDocDTO>()

    for (const d of ctx.profileReadiness.savedDocuments) {
      if (!savedByKey.has(d.docKey)) {
        savedByKey.set(d.docKey, d)
      }
    }

    const uploadedKeys = new Set(uploadedSaved.map(u => u.docKey))
    const selectedReusedDocs: SavedParticipantDocDTO[] = []

    if (input.reusedDocIds?.length) {
      for (const docId of input.reusedDocIds) {
        const found = savedById.get(docId)

        if (found && !uploadedKeys.has(found.docKey)) {
          selectedReusedDocs.push(found)
        }
      }
    } else {
      // Otomatis pakai dokumen profil yang cocok dengan requirement pelatihan bila user tidak mengganti
      for (const reqItem of ctx.parsedRequirements) {
        if (reqItem.kind === 'document' && reqItem.docKey && !uploadedKeys.has(reqItem.docKey)) {
          const match = savedByKey.get(reqItem.docKey)

          if (match) {
            selectedReusedDocs.push(match)
          }
        }
      }
    }

    // Pastikan seluruh requirement dokumen wajib terpenuhi
    const fulfilledKeys = new Set<string>([
      ...uploadedSaved.map(u => u.docKey),
      ...selectedReusedDocs.map(d => d.docKey),
      ...ctx.profileReadiness.savedDocuments
        .filter(d => !uploadedKeys.has(d.docKey))
        .map(d => d.docKey)
    ])

    for (const reqItem of ctx.parsedRequirements) {
      if (reqItem.kind === 'document' && reqItem.required && reqItem.docKey) {
        if (!fulfilledKeys.has(reqItem.docKey)) {
          return {
            success: false as const,
            statusCode: 400,
            message: `Dokumen persyaratan "${reqItem.docLabel || reqItem.text}" wajib diunggah.`
          }
        }
      }
    }

    const finalBirthDateRaw = toStr(input.birthDate) || current.birthDate
    let parsedBirthDate: Date | null = null

    if (finalBirthDateRaw) {
      const dt = new Date(finalBirthDateRaw)

      if (!Number.isNaN(dt.getTime())) {
        parsedBirthDate = dt
      }
    }

    const nextRegStatus = ctx.eligibility.willWaitlist
      ? RegistrationStatus.WAITLISTED
      : RegistrationStatus.PENDING

    const registrationCode = `REG-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`

    const actorName = finalFullName || ctx.actor.username || ctx.actor.email || userId

    const docEntriesToAttach = [
      ...uploadedSaved.map(u => ({
        documentType: u.docKey.toUpperCase(),
        documentName: u.title,
        fileName: u.fileName,
        fileUrl: u.fileUrl
      })),
      ...selectedReusedDocs.map(d => ({
        documentType: d.docKey.toUpperCase(),
        documentName: d.title,
        fileName: d.fileName,
        fileUrl: d.fileUrl
      }))
    ]

    const result = await prisma.$transaction(async tx => {
      await tx.user.update({
        where: { id: userId },
        data: { fullName: finalFullName }
      })

      await tx.profile.upsert({
        where: { userId },
        create: {
          userId,
          nik: finalNik,
          phone: finalPhone,
          birthPlace: toStr(input.birthPlace) || current.birthPlace || null,
          birthDate: parsedBirthDate,
          gender: toStr(input.gender) || current.gender || null,
          provinceCode: toStr(input.provinceCode) || current.provinceCode || null,
          provinceName: toStr(input.provinceName) || current.provinceName || null,
          regencyCode: toStr(input.regencyCode) || current.regencyCode || null,
          regencyName: toStr(input.regencyName) || current.regencyName || null,
          districtCode: toStr(input.districtCode) || current.districtCode || null,
          districtName: toStr(input.districtName) || current.districtName || null,
          villageCode: toStr(input.villageCode) || current.villageCode || null,
          villageName: toStr(input.villageName) || current.villageName || null,
          address: finalAddress,
          postalCode: toStr(input.postalCode) || current.postalCode || null
        },
        update: {
          nik: finalNik,
          phone: finalPhone,
          birthPlace: toStr(input.birthPlace) || current.birthPlace || null,
          birthDate: parsedBirthDate,
          gender: toStr(input.gender) || current.gender || null,
          provinceCode: toStr(input.provinceCode) || current.provinceCode || null,
          provinceName: toStr(input.provinceName) || current.provinceName || null,
          regencyCode: toStr(input.regencyCode) || current.regencyCode || null,
          regencyName: toStr(input.regencyName) || current.regencyName || null,
          districtCode: toStr(input.districtCode) || current.districtCode || null,
          districtName: toStr(input.districtName) || current.districtName || null,
          villageCode: toStr(input.villageCode) || current.villageCode || null,
          villageName: toStr(input.villageName) || current.villageName || null,
          address: finalAddress,
          postalCode: toStr(input.postalCode) || current.postalCode || null
        }
      })

      const participantProfile = await tx.participantProfile.upsert({
        where: { userId },
        create: {
          userId,
          participantCode: `PST-${new Date().getFullYear()}-${crypto
            .randomBytes(3)
            .toString('hex')
            .toUpperCase()}`,
          education: finalEducation,
          institution: toStr(input.institution) || current.institution || null,
          occupation: finalOccupation,
          businessName: toStr(input.businessName) || current.businessName || null,
          businessField: toStr(input.businessField) || current.businessField || null,
          motivation: toStr(input.motivation) || current.motivation || null
        },
        update: {
          education: finalEducation,
          institution: toStr(input.institution) || current.institution || null,
          occupation: finalOccupation,
          businessName: toStr(input.businessName) || current.businessName || null,
          businessField: toStr(input.businessField) || current.businessField || null,
          motivation: toStr(input.motivation) || current.motivation || null
        }
      })

      if (uploadedSaved.length > 0) {
        const replaceKeys = uploadedSaved
          .map(u => u.docKey)
          .filter(k => k === 'ktp' || k === 'ijazah' || k === 'sertifikat')

        if (replaceKeys.length > 0) {
          await tx.participantDocument.deleteMany({
            where: {
              participantProfileId: participantProfile.id,
              docKey: { in: replaceKeys }
            }
          })
        }

        await tx.participantDocument.createMany({
          data: uploadedSaved.map(u => ({
            participantProfileId: participantProfile.id,
            docKey: u.docKey,
            title: u.title,
            fileName: u.fileName,
            fileUrl: u.fileUrl,
            fileSize: u.fileSize,
            mimeType: u.mimeType,
            verificationStatus: DocumentVerificationStatus.PENDING
          }))
        })
      }

      const registration = await tx.trainingRegistration.upsert({
        where: {
          trainingId_userId: {
            trainingId: ctx.training.id,
            userId
          }
        },
        create: {
          registrationCode,
          trainingId: ctx.training.id,
          userId,
          registrationStatus: nextRegStatus,
          adminNotes: toStr(input.notes) || null
        },
        update: {
          registrationCode,
          registrationStatus: nextRegStatus,
          registeredAt: new Date(),
          reviewedAt: null,
          reviewedById: null,
          reviewedByName: null,
          rejectionReason: null,
          adminNotes: toStr(input.notes) || null
        }
      })

      await tx.registrationDocument.deleteMany({
        where: { registrationId: registration.id }
      })

      if (docEntriesToAttach.length > 0) {
        await tx.registrationDocument.createMany({
          data: docEntriesToAttach.map(doc => ({
            registrationId: registration.id,
            documentType: doc.documentType,
            documentName: doc.documentName,
            fileName: doc.fileName,
            fileUrl: doc.fileUrl,
            verificationStatus: DocumentVerificationStatus.PENDING
          }))
        })
      }

      if (nextRegStatus === RegistrationStatus.PENDING) {
        await tx.trainingParticipant.upsert({
          where: {
            trainingId_userId: {
              trainingId: ctx.training.id,
              userId
            }
          },
          create: {
            trainingId: ctx.training.id,
            userId,
            attendanceStatus: ParticipantAttendanceStatus.REGISTERED
          },
          update: {
            attendanceStatus: ParticipantAttendanceStatus.REGISTERED
          }
        })
      }

      await tx.registrationHistory.create({
        data: {
          registrationId: registration.id,
          action: RegistrationHistoryAction.SUBMITTED,
          previousStatus: ctx.existingEnrollment?.registrationStatus ?? null,
          newStatus: nextRegStatus,
          description: `Peserta ${actorName} mengirim pendaftaran pelatihan "${ctx.training.title}" melalui halaman registrasi publik.`,
          notes: toStr(input.notes) || null,
          changedById: userId,
          changedByName: actorName
        }
      })

      await tx.activityLog.create({
        data: {
          userId,
          actorName,
          activity: 'Pendaftaran Pelatihan',
          action: 'PUBLIC_TRAINING_REGISTERED',
          auditAction: AuditAction.CREATE,
          module: 'public_training_registration',
          description: `Peserta ${actorName} mendaftar pelatihan "${ctx.training.title}" (${ctx.training.code}).`,
          status: 'success',
          targetType: 'Training',
          targetId: ctx.training.id,
          targetName: ctx.training.title,
          metadata: {
            registrationId: registration.id,
            registrationCode: registration.registrationCode,
            trainingCode: ctx.training.code,
            registrationStatus: nextRegStatus,
            attachedDocumentsCount: docEntriesToAttach.length
          }
        }
      })

      return registration
    })

    void Promise.allSettled([
      NotificationService.create({
        scope: 'USER',
        userId,
        category: 'REGISTRATION',
        title:
          nextRegStatus === RegistrationStatus.WAITLISTED
            ? 'Masuk Daftar Tunggu Pelatihan'
            : 'Pendaftaran Pelatihan Terkirim',
        subtitle:
          nextRegStatus === RegistrationStatus.WAITLISTED
            ? `Pendaftaran Anda pada "${ctx.training.title}" (${result.registrationCode}) masuk daftar tunggu.`
            : `Pendaftaran Anda pada "${ctx.training.title}" (${result.registrationCode}) sedang menunggu verifikasi petugas.`,
        href: '/participant/registrations',
        avatarIcon: 'tabler-send-2',
        avatarColor: 'info'
      }),
      NotificationService.notifyAdminsAndStaff({
        category: 'REGISTRATION',
        title: 'Pendaftaran Pelatihan Baru',
        subtitle: `${actorName} mendaftar pada pelatihan "${ctx.training.title}" (${result.registrationCode}).`,
        adminHref: '/admin/registrations',
        staffHref: '/staff/registrations',
        avatarIcon: 'tabler-user-plus',
        avatarColor: 'primary',
        excludeUserIds: [userId]
      })
    ])

    return {
      success: true as const,
      statusCode: 201,
      message:
        nextRegStatus === RegistrationStatus.WAITLISTED
          ? `Pendaftaran Anda pada "${ctx.training.title}" berhasil masuk ke daftar tunggu.`
          : `Pendaftaran pelatihan "${ctx.training.title}" berhasil dikirim!`,
      data: {
        registrationId: result.id,
        registrationCode: result.registrationCode,
        registrationStatus: result.registrationStatus
      }
    }
  }
}
