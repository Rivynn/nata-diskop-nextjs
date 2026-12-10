import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'

import { PanelType, UserStatus } from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'
import { ActivityLogService } from '@/services/activity-log.service'
import { NotificationService } from '@/services/notification.service'

export type ParticipantDocItem = {
  id: string
  key: 'ktp' | 'ijazah' | 'sertifikat' | 'additional'
  title: string
  fileUrl: string
  fileName: string
  fileSize: number
  mimeType: string
  verificationStatus?: 'PENDING' | 'APPROVED' | 'REJECTED'
  verificationNotes?: string | null
  uploadedAt: string
}

export type ParticipantProfileData = {
  user: {
    id: string
    fullName: string
    email: string | null
    username: string | null
    status: string
  }
  baseProfile: {
    nik: string
    phone: string
    birthPlace: string
    birthDate: string
    gender: string
    nationality: string
    maritalStatus: string
    religion: string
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
    avatarUrl: string
  }
  participantProfile: {
    participantCode: string | null
    institution: string
    education: string
    major: string
    graduationYear: string
    occupation: string
    companyName: string
    position: string
    businessName: string
    businessField: string
    interest: string
    purpose: string
    motivation: string
    batchLabel: string | null
    verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED'
    verificationNotes: string | null
    verifiedAt: string | null
    notes: string
  }
  documents: ParticipantDocItem[]
}

export type UploadedDocFile = {
  key: 'ktp' | 'ijazah' | 'sertifikat' | 'additional'
  title: string
  file: File
}

export type UpdateParticipantProfileInput = {
  fullName: string
  nik?: string
  phone?: string
  birthPlace?: string
  birthDate?: string | null
  gender?: string
  nationality?: string
  maritalStatus?: string
  religion?: string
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
  avatarDataUrl?: string | null
  avatarUrl?: string
  institution?: string
  education?: string
  major?: string
  graduationYear?: string
  occupation?: string
  companyName?: string
  position?: string
  businessName?: string
  businessField?: string
  interest?: string
  purpose?: string
  motivation?: string
  notes?: string
  uploadedFiles?: UploadedDocFile[]
  removedDocIds?: string[]
  removedSlotKeys?: ('ktp' | 'ijazah' | 'sertifikat')[]
}

const toStr = (v?: string | null) => (v ?? '').trim()
const toNull = (v?: string | null) => {
  const s = (v ?? '').trim()
  return s.length > 0 ? s : null
}

function formatDateInput(d?: Date | null): string {
  if (!d) return ''
  const date = new Date(d)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

/* ============================================================
   FILE STORAGE HELPERS (SAMA SEPERTI INSTRUCTOR SERVICE)
============================================================ */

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

/* ============================================================
   PARTICIPANT PROFILE SERVICE
============================================================ */

export const ParticipantProfileService = {
  async getByUserId(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        username: true,
        status: true,
        profile: true,
        participantProfile: {
          include: {
            documents: {
              orderBy: { createdAt: 'desc' }
            }
          }
        }
      }
    })

    if (!user) {
      return {
        success: false as const,
        statusCode: 404,
        message: 'Pengguna tidak ditemukan.',
        data: undefined
      }
    }

    const p = user.profile
    const pp = user.participantProfile

    const data: ParticipantProfileData = {
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        username: user.username,
        status: user.status
      },
      baseProfile: {
        nik: toStr(p?.nik),
        phone: toStr(p?.phone),
        birthPlace: toStr(p?.birthPlace),
        birthDate: formatDateInput(p?.birthDate),
        gender: toStr(p?.gender),
        nationality: toStr(p?.nationality) || 'Indonesia',
        maritalStatus: toStr(p?.maritalStatus),
        religion: toStr(p?.religion),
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
        avatarUrl: toStr(p?.avatarUrl)
      },
      participantProfile: {
        participantCode: pp?.participantCode ?? null,
        institution: toStr(pp?.institution),
        education: toStr(pp?.education),
        major: toStr(pp?.major),
        graduationYear: toStr(pp?.graduationYear),
        occupation: toStr(pp?.occupation),
        companyName: toStr(pp?.companyName),
        position: toStr(pp?.position),
        businessName: toStr(pp?.businessName),
        businessField: toStr(pp?.businessField),
        interest: toStr(pp?.interest),
        purpose: toStr(pp?.purpose),
        motivation: toStr(pp?.motivation),
        batchLabel: pp?.batchLabel ?? null,
        verificationStatus: pp?.verificationStatus ?? 'PENDING',
        verificationNotes: pp?.verificationNotes ?? null,
        verifiedAt: pp?.verifiedAt ? pp.verifiedAt.toISOString() : null,
        notes: toStr(pp?.notes)
      },
      documents: (pp?.documents ?? []).map(doc => ({
        id: doc.id,
        key:
          doc.docKey === 'ktp' ||
          doc.docKey === 'ijazah' ||
          doc.docKey === 'sertifikat' ||
          doc.docKey === 'additional'
            ? doc.docKey
            : 'additional',
        title: doc.title,
        fileUrl: doc.fileUrl,
        fileName: doc.fileName,
        fileSize: doc.fileSize,
        mimeType: doc.mimeType,
        verificationStatus: doc.verificationStatus,
        verificationNotes: doc.verificationNotes ?? null,
        uploadedAt: doc.createdAt.toISOString()
      }))
    }

    return {
      success: true as const,
      statusCode: 200,
      message: 'Biodata peserta berhasil dimuat.',
      data
    }
  },

  async updateByUserId(userId: string, input: UpdateParticipantProfileInput) {
    const cleanFullName = toStr(input.fullName)
    if (cleanFullName.length < 2) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Nama lengkap wajib diisi minimal 2 karakter.',
        data: undefined
      }
    }

    const cleanNik = toNull(input.nik)
    if (cleanNik) {
      const existingNik = await prisma.profile.findFirst({
        where: {
          nik: cleanNik,
          userId: { not: userId }
        },
        select: { id: true }
      })
      if (existingNik) {
        return {
          success: false as const,
          statusCode: 409,
          message: 'NIK sudah digunakan oleh akun lain.',
          data: undefined
        }
      }
    }

    let parsedBirthDate: Date | null = null
    if (input.birthDate && input.birthDate.trim()) {
      const d = new Date(input.birthDate.trim())
      if (!Number.isNaN(d.getTime())) {
        parsedBirthDate = d
      }
    }

    // 1. Proses Avatar (ikut pola instructor: base64 disimpan ke public/uploads/avatars)
    const currentProfile = await prisma.profile.findUnique({
      where: { userId },
      select: { avatarUrl: true }
    })

    let avatarUrl: string | null = currentProfile?.avatarUrl ?? null
    if (input.avatarDataUrl && input.avatarDataUrl.startsWith('data:image/')) {
      avatarUrl = await saveDataUrlToDisk(input.avatarDataUrl, 'avatars')
    } else if (input.avatarUrl && !input.avatarUrl.startsWith('data:')) {
      avatarUrl = toNull(input.avatarUrl)
    }

    // Guard terakhir: cegah base64 panjang masuk ke kolom avatar_url (menghindari P2000)
    if (avatarUrl && avatarUrl.startsWith('data:')) {
      avatarUrl = currentProfile?.avatarUrl ?? null
    }

    // 2. Proses Dokumen Pendukung (jika ada file diunggah)
    const savedDocs: ParticipantDocItem[] = []
    if (input.uploadedFiles?.length) {
      for (const item of input.uploadedFiles) {
        const saved = await saveUploadedFileToDisk(item.file, 'participant-documents')
        savedDocs.push({
          id: crypto.randomUUID(),
          key: item.key,
          title: item.title,
          ...saved,
          uploadedAt: new Date().toISOString()
        })
      }
    }

    let actorDisplayName = cleanFullName
    let savedDocsCount = 0

    // 3. Simpan Data + Activity Log + Notifikasi Admin & Pegawai
    await prisma.$transaction(async tx => {
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: {
          fullName: cleanFullName,
          updatedById: userId
        },
        select: {
          id: true,
          fullName: true,
          username: true,
          email: true
        }
      })

      actorDisplayName = updatedUser.fullName || cleanFullName
      savedDocsCount = savedDocs.length

      await tx.profile.upsert({
        where: { userId },
        create: {
          userId,
          nik: cleanNik,
          phone: toNull(input.phone),
          birthPlace: toNull(input.birthPlace),
          birthDate: parsedBirthDate,
          gender: toNull(input.gender),
          nationality: toNull(input.nationality) ?? 'Indonesia',
          maritalStatus: toNull(input.maritalStatus),
          religion: toNull(input.religion),
          provinceCode: toNull(input.provinceCode),
          provinceName: toNull(input.provinceName),
          regencyCode: toNull(input.regencyCode),
          regencyName: toNull(input.regencyName),
          districtCode: toNull(input.districtCode),
          districtName: toNull(input.districtName),
          villageCode: toNull(input.villageCode),
          villageName: toNull(input.villageName),
          address: toNull(input.address),
          postalCode: toNull(input.postalCode),
          avatarUrl
        },
        update: {
          nik: cleanNik,
          phone: toNull(input.phone),
          birthPlace: toNull(input.birthPlace),
          birthDate: parsedBirthDate,
          gender: toNull(input.gender),
          nationality: toNull(input.nationality) ?? 'Indonesia',
          maritalStatus: toNull(input.maritalStatus),
          religion: toNull(input.religion),
          provinceCode: toNull(input.provinceCode),
          provinceName: toNull(input.provinceName),
          regencyCode: toNull(input.regencyCode),
          regencyName: toNull(input.regencyName),
          districtCode: toNull(input.districtCode),
          districtName: toNull(input.districtName),
          villageCode: toNull(input.villageCode),
          villageName: toNull(input.villageName),
          address: toNull(input.address),
          postalCode: toNull(input.postalCode),
          avatarUrl
        }
      })

      const upsertedParticipant = await tx.participantProfile.upsert({
        where: { userId },
        create: {
          userId,
          institution: toNull(input.institution),
          education: toNull(input.education),
          major: toNull(input.major),
          graduationYear: toNull(input.graduationYear),
          occupation: toNull(input.occupation),
          companyName: toNull(input.companyName),
          position: toNull(input.position),
          businessName: toNull(input.businessName),
          businessField: toNull(input.businessField),
          interest: toNull(input.interest),
          purpose: toNull(input.purpose),
          motivation: toNull(input.motivation),
          notes: toNull(input.notes)
        },
        update: {
          institution: toNull(input.institution),
          education: toNull(input.education),
          major: toNull(input.major),
          graduationYear: toNull(input.graduationYear),
          occupation: toNull(input.occupation),
          companyName: toNull(input.companyName),
          position: toNull(input.position),
          businessName: toNull(input.businessName),
          businessField: toNull(input.businessField),
          interest: toNull(input.interest),
          purpose: toNull(input.purpose),
          motivation: toNull(input.motivation),
          notes: toNull(input.notes)
        }
      })

      // 4. Sinkronkan dokumen peserta ke tabel participant_documents
      const validSlotKeys = new Set(['ktp', 'ijazah', 'sertifikat'])
      const removedSlotKeys = (input.removedSlotKeys ?? []).filter(k => validSlotKeys.has(k))
      const removedDocIds = (input.removedDocIds ?? []).filter(
        id => typeof id === 'string' && id.trim().length > 0
      )

      const replacedSlotKeys = savedDocs
        .map(d => d.key)
        .filter(k => validSlotKeys.has(k))

      const keysToClear = Array.from(new Set([...removedSlotKeys, ...replacedSlotKeys]))

      if (keysToClear.length > 0) {
        await tx.participantDocument.deleteMany({
          where: {
            participantProfileId: upsertedParticipant.id,
            docKey: { in: keysToClear }
          }
        })
      }

      if (removedDocIds.length > 0) {
        await tx.participantDocument.deleteMany({
          where: {
            participantProfileId: upsertedParticipant.id,
            id: { in: removedDocIds }
          }
        })
      }

      if (savedDocs.length > 0) {
        await tx.participantDocument.createMany({
          data: savedDocs.map(doc => ({
            participantProfileId: upsertedParticipant.id,
            docKey: doc.key,
            title: doc.title,
            fileName: doc.fileName,
            fileUrl: doc.fileUrl,
            fileSize: doc.fileSize,
            mimeType: doc.mimeType
          }))
        })
      }
    })

    const result = await this.getByUserId(userId)

    void Promise.allSettled([
      ActivityLogService.record({
        userId,
        actorName: actorDisplayName,
        activity: 'Memperbarui Biodata Peserta',
        action: 'update',
        module: 'PARTICIPANT_PROFILE',
        description: `Peserta ${actorDisplayName} memperbarui data profil${savedDocsCount > 0 ? ` dan ${savedDocsCount} dokumen pendukung` : ''}.`,
        targetType: 'User',
        targetId: userId,
        targetName: actorDisplayName,
        metadata: {
          uploadedDocsCount: savedDocsCount
        }
      }),
      NotificationService.notifyAdminsAndStaff({
        category: 'PARTICIPANT',
        title: 'Pembaruan Biodata Peserta',
        subtitle: `${actorDisplayName} memperbarui biodata${savedDocsCount > 0 ? ` serta mengunggah ${savedDocsCount} dokumen baru` : ''}.`,
        adminHref: `/admin/participants/${userId}`,
        staffHref: `/staff/participants/${userId}`,
        avatarIcon: 'tabler-user-edit',
        avatarColor: 'info',
        excludeUserIds: [userId]
      })
    ])

    return {
      ...result,
      message: 'Biodata berhasil disimpan.'
    }
  }
}
