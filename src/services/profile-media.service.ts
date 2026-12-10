import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

import { ProfileMediaCategory } from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'
import { ActivityLogService } from '@/services/activity-log.service'

export type ProfileMediaDocumentType = 'image' | 'pdf' | 'document'

export type ProfileMediaCategoryKey =
  | 'photo'
  | 'identity'
  | 'education'
  | 'certificate'
  | 'administration'
  | 'other'

export type ProfileMediaFileType = 'JPG' | 'JPEG' | 'PNG' | 'WEBP' | 'PDF' | 'DOCX'

export type ProfileMediaItem = {
  id: string
  name: string
  description: string
  type: ProfileMediaDocumentType
  category: ProfileMediaCategoryKey
  fileType: ProfileMediaFileType
  size: string
  updatedAt: string
  fileUrl: string
  preview?: string
  verified?: boolean
  source: string
  canDelete: boolean
}

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024 // 10 MB

const CATEGORY_TO_PRISMA: Record<ProfileMediaCategoryKey, ProfileMediaCategory> = {
  photo: ProfileMediaCategory.PHOTO,
  identity: ProfileMediaCategory.IDENTITY,
  education: ProfileMediaCategory.EDUCATION,
  certificate: ProfileMediaCategory.CERTIFICATE,
  administration: ProfileMediaCategory.ADMINISTRATION,
  other: ProfileMediaCategory.OTHER
}

const PRISMA_TO_CATEGORY: Record<ProfileMediaCategory, ProfileMediaCategoryKey> = {
  PHOTO: 'photo',
  IDENTITY: 'identity',
  EDUCATION: 'education',
  CERTIFICATE: 'certificate',
  ADMINISTRATION: 'administration',
  OTHER: 'other'
}

function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return 'Tersimpan'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatDateIndo(date: Date | string | null | undefined): string {
  if (!date) return '-'
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  }).format(d)
}

function resolveDocMeta(
  fileName: string,
  mimeType?: string | null
): { type: ProfileMediaDocumentType; fileType: ProfileMediaFileType } {
  const ext = path.extname(fileName || '').toLowerCase()
  const mime = (mimeType || '').toLowerCase()

  if (mime.includes('pdf') || ext === '.pdf') {
    return { type: 'pdf', fileType: 'PDF' }
  }
  if (mime.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(ext)) {
    const fileType: ProfileMediaFileType =
      ext === '.png'
        ? 'PNG'
        : ext === '.webp'
          ? 'WEBP'
          : ext === '.jpeg'
            ? 'JPEG'
            : 'JPG'
    return { type: 'image', fileType }
  }

  return { type: 'document', fileType: 'DOCX' }
}

function categorizeRegistrationDoc(docType: string, docName: string): ProfileMediaCategoryKey {
  const txt = `${docType} ${docName}`.toLowerCase()
  if (/foto|avatar|photo/.test(txt)) return 'photo'
  if (/ktp|nik|kk|kartu\s*keluarga|identitas|npwp|sim/.test(txt)) return 'identity'
  if (/ijazah|transkrip|pendidikan|lulus/.test(txt)) return 'education'
  if (/sertifikat|certificate|kompetensi/.test(txt)) return 'certificate'
  return 'administration'
}

export const ProfileMediaService = {
  async listForUser(userId: string): Promise<ProfileMediaItem[]> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        updatedAt: true,
        profile: {
          select: {
            avatarUrl: true,
            updatedAt: true
          }
        },
        profileMedia: {
          orderBy: { createdAt: 'desc' }
        },
        participantProfile: {
          select: {
            documents: {
              orderBy: { createdAt: 'desc' }
            }
          }
        },
        trainerProfile: {
          select: {
            documents: {
              orderBy: { createdAt: 'desc' }
            }
          }
        },
        employee: {
          select: {
            documents: {
              orderBy: { createdAt: 'desc' }
            }
          }
        },
        trainingRegistrations: {
          orderBy: { registeredAt: 'desc' },
          select: {
            training: { select: { title: true } },
            documents: {
              orderBy: { uploadedAt: 'desc' }
            }
          }
        },
        trainingParticipations: {
          orderBy: { joinedAt: 'desc' },
          select: {
            training: { select: { title: true, code: true } },
            certificates: {
              where: { status: 'ISSUED' },
              orderBy: { issuedAt: 'desc' }
            }
          }
        }
      }
    })

    if (!user) return []

    const items: ProfileMediaItem[] = []

    // 1. Pas Foto Profil (avatarUrl)
    if (user.profile?.avatarUrl?.trim()) {
      const avatarUrl = user.profile.avatarUrl.trim()
      const meta = resolveDocMeta(avatarUrl, 'image/jpeg')
      items.push({
        id: `avatar-${user.id}`,
        name: 'Pas Foto Profil',
        description: `Foto profil resmi akun ${user.fullName}`,
        type: 'image',
        category: 'photo',
        fileType: meta.fileType,
        size: 'Tersimpan',
        updatedAt: formatDateIndo(user.profile.updatedAt ?? user.updatedAt),
        fileUrl: avatarUrl,
        preview: avatarUrl,
        verified: true,
        source: 'Profil Akun',
        canDelete: false
      })
    }

    // 2. Dokumen Unggahan Langsung di Tab Media & Dokumen (UserProfileMedia)
    for (const m of user.profileMedia) {
      const meta = resolveDocMeta(m.fileName || m.fileUrl, m.mimeType)
      items.push({
        id: m.id,
        name: m.title,
        description: m.description || m.fileName,
        type: meta.type,
        category: PRISMA_TO_CATEGORY[m.category] ?? 'other',
        fileType: meta.fileType,
        size: formatBytes(m.fileSize),
        updatedAt: formatDateIndo(m.updatedAt),
        fileUrl: m.fileUrl,
        preview: meta.type === 'image' ? m.fileUrl : undefined,
        verified: m.verified,
        source: 'Media Profil',
        canDelete: true
      })
    }

    // 3. Dokumen Profil Peserta (ParticipantDocument)
    for (const doc of user.participantProfile?.documents ?? []) {
      const meta = resolveDocMeta(doc.fileName || doc.fileUrl, doc.mimeType)
      const category: ProfileMediaCategoryKey =
        doc.docKey === 'ktp'
          ? 'identity'
          : doc.docKey === 'ijazah'
            ? 'education'
            : doc.docKey === 'sertifikat'
              ? 'certificate'
              : 'other'

      items.push({
        id: `partdoc-${doc.id}`,
        name: doc.title,
        description: doc.fileName,
        type: meta.type,
        category,
        fileType: meta.fileType,
        size: formatBytes(doc.fileSize),
        updatedAt: formatDateIndo(doc.updatedAt),
        fileUrl: doc.fileUrl,
        preview: meta.type === 'image' ? doc.fileUrl : undefined,
        verified: doc.verificationStatus === 'APPROVED',
        source: 'Dokumen Peserta',
        canDelete: false
      })
    }

    // 4. Dokumen Pelatih (TrainerDocument)
    for (const doc of user.trainerProfile?.documents ?? []) {
      const meta = resolveDocMeta(doc.fileName || doc.fileUrl, doc.mimeType)
      const category: ProfileMediaCategoryKey =
        doc.documentType === 'KTP'
          ? 'identity'
          : doc.documentType === 'IJAZAH'
            ? 'education'
            : doc.documentType === 'KOMPETENSI' || doc.documentType === 'PELATIHAN'
              ? 'certificate'
              : 'other'

      items.push({
        id: `trdoc-${doc.id}`,
        name: doc.title,
        description: doc.description || doc.fileName,
        type: meta.type,
        category,
        fileType: meta.fileType,
        size: formatBytes(doc.fileSize),
        updatedAt: formatDateIndo(doc.updatedAt),
        fileUrl: doc.fileUrl,
        preview: meta.type === 'image' ? doc.fileUrl : undefined,
        verified: doc.status === 'VERIFIED',
        source: 'Dokumen Pelatih',
        canDelete: false
      })
    }

    // 5. Dokumen Pegawai (EmployeeDocument)
    for (const doc of user.employee?.documents ?? []) {
      const meta = resolveDocMeta(doc.fileName || doc.fileUrl, doc.mimeType)
      const category: ProfileMediaCategoryKey =
        doc.documentType === 'KTP'
          ? 'identity'
          : doc.documentType === 'IJAZAH'
            ? 'education'
            : doc.documentType === 'SERTIFIKAT'
              ? 'certificate'
              : doc.documentType === 'SK_PENGANGKATAN' || doc.documentType === 'KONTRAK_KERJA'
                ? 'administration'
                : 'other'

      items.push({
        id: `empdoc-${doc.id}`,
        name: doc.title,
        description: doc.description || doc.fileName,
        type: meta.type,
        category,
        fileType: meta.fileType,
        size: formatBytes(doc.fileSize),
        updatedAt: formatDateIndo(doc.updatedAt),
        fileUrl: doc.fileUrl,
        preview: meta.type === 'image' ? doc.fileUrl : undefined,
        verified: doc.status === 'VERIFIED',
        source: 'Dokumen Pegawai',
        canDelete: false
      })
    }

    // 6. Dokumen Pendaftaran Pelatihan (RegistrationDocument)
    for (const reg of user.trainingRegistrations) {
      for (const doc of reg.documents) {
        const meta = resolveDocMeta(doc.fileName || doc.fileUrl, null)
        items.push({
          id: `regdoc-${doc.id}`,
          name: doc.documentName,
          description: `${reg.training.title} • ${doc.fileName}`,
          type: meta.type,
          category: categorizeRegistrationDoc(doc.documentType, doc.documentName),
          fileType: meta.fileType,
          size: 'Tersimpan',
          updatedAt: formatDateIndo(doc.uploadedAt),
          fileUrl: doc.fileUrl,
          preview: meta.type === 'image' ? doc.fileUrl : undefined,
          verified: doc.verificationStatus === 'APPROVED',
          source: 'Pendaftaran Pelatihan',
          canDelete: false
        })
      }
    }

    // 7. Sertifikat Pelatihan Terbit (TrainingCertificate)
    for (const tp of user.trainingParticipations) {
      for (const cert of tp.certificates) {
        const certUrl = cert.fileUrl || `/api/certificates/${cert.id}/print`
        items.push({
          id: `cert-${cert.id}`,
          name: `Sertifikat ${tp.training.title}`,
          description: `Nomor Sertifikat: ${cert.certificateNumber}`,
          type: 'pdf',
          category: 'certificate',
          fileType: 'PDF',
          size: 'Resmi Terbit',
          updatedAt: formatDateIndo(cert.issuedAt),
          fileUrl: certUrl,
          verified: true,
          source: 'Sertifikat Pelatihan',
          canDelete: false
        })
      }
    }

    return items
  },

  async uploadMedia(
    userId: string,
    input: {
      title: string
      description?: string
      category: ProfileMediaCategoryKey
      file: File
    }
  ) {
    const cleanTitle = input.title.trim()
    if (!cleanTitle) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Nama dokumen wajib diisi.'
      }
    }

    if (!input.file || input.file.size <= 0) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'File dokumen wajib dipilih.'
      }
    }

    if (input.file.size > MAX_UPLOAD_BYTES) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Ukuran file maksimal 10 MB.'
      }
    }

    const ext = path.extname(input.file.name || '').toLowerCase() || '.bin'
    const allowedExt = new Set(['.jpg', '.jpeg', '.png', '.webp', '.pdf', '.doc', '.docx'])
    if (!allowedExt.has(ext)) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Format file hanya mendukung JPG, PNG, WEBP, PDF, DOC, atau DOCX.'
      }
    }

    const buffer = Buffer.from(await input.file.arrayBuffer())
    const safeBase = path
      .basename(input.file.name, ext)
      .replace(/[^a-zA-Z0-9-_]/g, '_')
      .slice(0, 50)

    const storedName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase}${ext}`
    const relDir = path.posix.join('/uploads', 'profile-media')
    const absDir = path.join(process.cwd(), 'public', 'uploads', 'profile-media')
    await fs.mkdir(absDir, { recursive: true })
    await fs.writeFile(path.join(absDir, storedName), buffer)

    const fileUrl = path.posix.join(relDir, storedName)
    const prismaCategory = CATEGORY_TO_PRISMA[input.category] ?? ProfileMediaCategory.OTHER

    const created = await prisma.userProfileMedia.create({
      data: {
        userId,
        title: cleanTitle.slice(0, 150),
        description: input.description?.trim().slice(0, 255) || null,
        category: prismaCategory,
        fileName: input.file.name.slice(0, 255),
        fileUrl,
        fileSize: buffer.length,
        mimeType: input.file.type || 'application/octet-stream'
      }
    })

    void ActivityLogService.record({
      userId,
      activity: 'Mengunggah Media Profil',
      action: 'create',
      module: 'PROFILE_MEDIA',
      description: `Mengunggah dokumen "${created.title}" (${created.fileName}).`,
      targetType: 'UserProfileMedia',
      targetId: created.id,
      targetName: created.title
    })

    const meta = resolveDocMeta(created.fileName, created.mimeType)
    const item: ProfileMediaItem = {
      id: created.id,
      name: created.title,
      description: created.description || created.fileName,
      type: meta.type,
      category: PRISMA_TO_CATEGORY[created.category],
      fileType: meta.fileType,
      size: formatBytes(created.fileSize),
      updatedAt: formatDateIndo(created.updatedAt),
      fileUrl: created.fileUrl,
      preview: meta.type === 'image' ? created.fileUrl : undefined,
      verified: created.verified,
      source: 'Media Profil',
      canDelete: true
    }

    return {
      success: true as const,
      statusCode: 201,
      message: 'Dokumen berhasil diunggah.',
      data: item
    }
  },

  async deleteMedia(userId: string, mediaId: string) {
    const cleanId = mediaId.trim()
    if (!cleanId) {
      return { success: false as const, statusCode: 400, message: 'ID dokumen tidak valid.' }
    }

    const existing = await prisma.userProfileMedia.findFirst({
      where: { id: cleanId, userId }
    })

    if (!existing) {
      return {
        success: false as const,
        statusCode: 404,
        message: 'Dokumen tidak ditemukan atau tidak dapat dihapus dari halaman ini.'
      }
    }

    await prisma.userProfileMedia.delete({ where: { id: existing.id } })

    // Hapus file fisik lokal jika berada di /uploads/profile-media/
    if (existing.fileUrl.startsWith('/uploads/profile-media/')) {
      const absPath = path.join(process.cwd(), 'public', existing.fileUrl.replace(/^\/+/, ''))
      await fs.unlink(absPath).catch(() => undefined)
    }

    void ActivityLogService.record({
      userId,
      activity: 'Menghapus Media Profil',
      action: 'delete',
      module: 'PROFILE_MEDIA',
      description: `Menghapus dokumen "${existing.title}" (${existing.fileName}).`,
      targetType: 'UserProfileMedia',
      targetId: existing.id,
      targetName: existing.title
    })

    return {
      success: true as const,
      statusCode: 200,
      message: 'Dokumen berhasil dihapus.'
    }
  }
}
