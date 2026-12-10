import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'

import {
  TrainerDocumentStatus,
  TrainerDocumentType,
  type PrismaClient
} from '@/generated/prisma/client'

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp'
])

const MAX_DOC_BYTES = 5 * 1024 * 1024 // 5 MB

const DOCUMENT_TYPE_LABELS: Record<TrainerDocumentType, string> = {
  KTP: 'KTP',
  IJAZAH: 'Ijazah Terakhir',
  KOMPETENSI: 'Sertifikat Kompetensi',
  PELATIHAN: 'Sertifikat Pelatihan',
  ADDITIONAL: 'Dokumen Pendukung'
}

export class InstructorDocumentServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'InstructorDocumentServiceError'
    this.statusCode = statusCode
  }
}

export function normalizeDocumentType(raw?: string | null): TrainerDocumentType {
  const val = (raw || '').trim().toUpperCase()
  if (val in TrainerDocumentType) {
    return val as TrainerDocumentType
  }
  return TrainerDocumentType.ADDITIONAL
}

export function normalizeDocumentStatus(raw?: string | null): TrainerDocumentStatus {
  const val = (raw || '').trim().toUpperCase()
  if (val === 'VERIFIED' || val === 'APPROVED') return TrainerDocumentStatus.VERIFIED
  if (val === 'REJECTED' || val === 'DECLINED') return TrainerDocumentStatus.REJECTED
  return TrainerDocumentStatus.NEW
}

async function resolveTrainerProfile(prisma: PrismaClient, instructorId: string) {
  const cleanId = instructorId.trim()
  if (!cleanId) return null

  return (
    (await prisma.trainerProfile.findFirst({
      where: { id: cleanId, user: { deletedAt: null } },
      select: { id: true, userId: true }
    })) ??
    (await prisma.trainerProfile.findFirst({
      where: { userId: cleanId, user: { deletedAt: null } },
      select: { id: true, userId: true }
    })) ??
    (await prisma.trainerProfile.findFirst({
      where: { trainerCode: cleanId, user: { deletedAt: null } },
      select: { id: true, userId: true }
    }))
  )
}

async function saveUploadedFileToDisk(
  file: File,
  folder = 'trainer-documents'
): Promise<{ fileUrl: string; fileName: string; fileSize: number; mimeType: string }> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new InstructorDocumentServiceError(
      'Format file tidak didukung. Gunakan PDF, JPG, PNG, atau WebP.',
      400
    )
  }

  if (file.size > MAX_DOC_BYTES) {
    throw new InstructorDocumentServiceError('Ukuran file melebihi batas maksimal 5 MB.', 400)
  }

  const arrayBuffer = await file.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)

  const ext = path.extname(file.name) || (file.type === 'application/pdf' ? '.pdf' : '.bin')
  const safeBase =
    path
      .basename(file.name, ext)
      .replace(/[^a-zA-Z0-9-_]/g, '_')
      .slice(0, 50) || 'dokumen'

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

async function removeFileIfLocal(fileUrl?: string | null) {
  if (!fileUrl || !fileUrl.startsWith('/uploads/')) return
  const fullPath = path.join(process.cwd(), 'public', fileUrl.replace(/^\/+/, ''))
  await fs.unlink(fullPath).catch(() => null)
}

export async function createInstructorDocumentService(
  prisma: PrismaClient,
  instructorId: string,
  input: {
    file: File
    title?: string
    description?: string
    documentType?: string
    key?: string
  }
) {
  const profile = await resolveTrainerProfile(prisma, instructorId)
  if (!profile) {
    throw new InstructorDocumentServiceError('Data pelatih tidak ditemukan.', 404)
  }

  const saved = await saveUploadedFileToDisk(input.file, 'trainer-documents')
  const docType = normalizeDocumentType(input.documentType || input.key)
  const title =
    (input.title || '').trim() ||
    DOCUMENT_TYPE_LABELS[docType] ||
    input.file.name.replace(/\.[^/.]+$/, '') ||
    'Dokumen Pendukung'

  return prisma.trainerDocument.create({
    data: {
      trainerProfileId: profile.id,
      documentType: docType,
      title,
      description: input.description?.trim() || null,
      fileName: saved.fileName,
      fileUrl: saved.fileUrl,
      fileSize: saved.fileSize,
      mimeType: saved.mimeType,
      status: TrainerDocumentStatus.NEW
    }
  })
}

export async function patchInstructorDocumentService(
  prisma: PrismaClient,
  instructorId: string,
  docId: string,
  input: {
    status?: string
    title?: string
    description?: string | null
    rejectionReason?: string | null
    actorUserId?: string | null
  }
) {
  const profile = await resolveTrainerProfile(prisma, instructorId)
  if (!profile) {
    throw new InstructorDocumentServiceError('Data pelatih tidak ditemukan.', 404)
  }

  const existing = await prisma.trainerDocument.findFirst({
    where: {
      trainerProfileId: profile.id,
      OR: [{ id: docId }, { publicId: docId }]
    }
  })

  if (!existing) {
    throw new InstructorDocumentServiceError('Dokumen tidak ditemukan.', 404)
  }

  const nextStatus = input.status ? normalizeDocumentStatus(input.status) : existing.status
  const isVerified = nextStatus === TrainerDocumentStatus.VERIFIED
  const isRejected = nextStatus === TrainerDocumentStatus.REJECTED

  return prisma.trainerDocument.update({
    where: { id: existing.id },
    data: {
      status: nextStatus,
      ...(typeof input.title === 'string' && input.title.trim()
        ? { title: input.title.trim() }
        : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(isVerified
        ? {
          verifiedById: input.actorUserId ?? existing.verifiedById,
          verifiedAt: new Date(),
          rejectionReason: null
        }
        : isRejected
          ? {
            verifiedById: null,
            verifiedAt: null,
            rejectionReason:
              input.rejectionReason !== undefined
                ? input.rejectionReason
                : existing.rejectionReason
          }
          : {
            verifiedById: null,
            verifiedAt: null,
            rejectionReason: null
          })
    }
  })
}

export async function replaceInstructorDocumentService(
  prisma: PrismaClient,
  instructorId: string,
  docId: string,
  input: {
    file: File
    title?: string
    description?: string | null
  }
) {
  const profile = await resolveTrainerProfile(prisma, instructorId)
  if (!profile) {
    throw new InstructorDocumentServiceError('Data pelatih tidak ditemukan.', 404)
  }

  const existing = await prisma.trainerDocument.findFirst({
    where: {
      trainerProfileId: profile.id,
      OR: [{ id: docId }, { publicId: docId }]
    }
  })

  if (!existing) {
    throw new InstructorDocumentServiceError('Dokumen tidak ditemukan.', 404)
  }

  const saved = await saveUploadedFileToDisk(input.file, 'trainer-documents')
  const oldFileUrl = existing.fileUrl

  const updated = await prisma.trainerDocument.update({
    where: { id: existing.id },
    data: {
      title: (input.title || '').trim() || existing.title,
      description:
        input.description !== undefined ? input.description : existing.description,
      fileName: saved.fileName,
      fileUrl: saved.fileUrl,
      fileSize: saved.fileSize,
      mimeType: saved.mimeType,
      status: TrainerDocumentStatus.NEW,
      rejectionReason: null,
      verifiedById: null,
      verifiedAt: null
    }
  })

  await removeFileIfLocal(oldFileUrl)

  return updated
}

export async function deleteInstructorDocumentService(
  prisma: PrismaClient,
  instructorId: string,
  docId: string
) {
  const profile = await resolveTrainerProfile(prisma, instructorId)
  if (!profile) {
    throw new InstructorDocumentServiceError('Data pelatih tidak ditemukan.', 404)
  }

  const existing = await prisma.trainerDocument.findFirst({
    where: {
      trainerProfileId: profile.id,
      OR: [{ id: docId }, { publicId: docId }]
    }
  })

  if (!existing) {
    throw new InstructorDocumentServiceError('Dokumen tidak ditemukan.', 404)
  }

  await prisma.trainerDocument.delete({
    where: { id: existing.id }
  })

  await removeFileIfLocal(existing.fileUrl)
}
