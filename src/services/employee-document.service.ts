import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'

import {
  EmployeeDocumentStatus,
  EmployeeDocumentType,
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

const DOCUMENT_TYPE_LABELS: Record<EmployeeDocumentType, string> = {
  KTP: 'KTP',
  SK_PENGANGKATAN: 'SK Pengangkatan',
  KONTRAK_KERJA: 'Kontrak Kerja',
  IJAZAH: 'Ijazah Terakhir',
  SERTIFIKAT: 'Sertifikat / Surat Pendukung',
  ADDITIONAL: 'Dokumen Pendukung'
}

export class EmployeeDocumentServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'EmployeeDocumentServiceError'
    this.statusCode = statusCode
  }
}

export function normalizeEmployeeDocumentType(
  raw?: string | null
): EmployeeDocumentType {
  const val = (raw || '').trim().toUpperCase()
  if (val === 'APPOINTMENT' || val === 'ASSIGNMENT') {
    return EmployeeDocumentType.SK_PENGANGKATAN
  }
  if (val === 'CONTRACT') {
    return EmployeeDocumentType.KONTRAK_KERJA
  }
  if (val === 'EDUCATION') {
    return EmployeeDocumentType.IJAZAH
  }
  if (val === 'INTERNSHIP_LETTER' || val === 'ACCEPTANCE_LETTER') {
    return EmployeeDocumentType.SERTIFIKAT
  }
  if (val in EmployeeDocumentType) {
    return val as EmployeeDocumentType
  }
  return EmployeeDocumentType.ADDITIONAL
}

export function normalizeEmployeeDocumentStatus(
  raw?: string | null
): EmployeeDocumentStatus {
  const val = (raw || '').trim().toUpperCase()
  if (val === 'VERIFIED' || val === 'APPROVED') {
    return EmployeeDocumentStatus.VERIFIED
  }
  if (val === 'REJECTED' || val === 'DECLINED') {
    return EmployeeDocumentStatus.REJECTED
  }
  return EmployeeDocumentStatus.NEW
}

export async function resolveEmployeeRecord(
  prisma: PrismaClient,
  employeeId: string
) {
  const cleanId = employeeId.trim()
  if (!cleanId) return null

  return (
    (await prisma.employee.findFirst({
      where: { id: cleanId },
      select: { id: true, userId: true, employeeCode: true }
    })) ??
    (await prisma.employee.findFirst({
      where: { userId: cleanId },
      select: { id: true, userId: true, employeeCode: true }
    })) ??
    (await prisma.employee.findFirst({
      where: { employeeCode: cleanId },
      select: { id: true, userId: true, employeeCode: true }
    }))
  )
}

export async function saveEmployeeFileToDisk(
  file: File,
  folder = 'employee-documents'
): Promise<{
  fileUrl: string
  fileName: string
  fileSize: number
  mimeType: string
}> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new EmployeeDocumentServiceError(
      'Format file tidak didukung. Gunakan PDF, JPG, PNG, atau WebP.',
      400
    )
  }

  if (file.size > MAX_DOC_BYTES) {
    throw new EmployeeDocumentServiceError(
      'Ukuran file melebihi batas maksimal 5 MB.',
      400
    )
  }

  const arrayBuffer = await file.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)

  const ext =
    path.extname(file.name) ||
    (file.type === 'application/pdf' ? '.pdf' : '.bin')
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

export async function removeEmployeeFileIfLocal(fileUrl?: string | null) {
  if (!fileUrl || !fileUrl.startsWith('/uploads/')) return
  const fullPath = path.join(process.cwd(), 'public', fileUrl.replace(/^\/+/, ''))
  await fs.unlink(fullPath).catch(() => null)
}

export async function createEmployeeDocumentService(
  prisma: PrismaClient,
  employeeId: string,
  input: {
    file: File
    title?: string
    description?: string | null
    documentType?: string
    key?: string
    uploadedById?: string | null
  }
) {
  const employee = await resolveEmployeeRecord(prisma, employeeId)
  if (!employee) {
    throw new EmployeeDocumentServiceError(
      'Data pegawai tidak ditemukan.',
      404
    )
  }

  const saved = await saveEmployeeFileToDisk(input.file, 'employee-documents')
  const docType = normalizeEmployeeDocumentType(input.documentType || input.key)
  const title =
    (input.title || '').trim() ||
    DOCUMENT_TYPE_LABELS[docType] ||
    input.file.name.replace(/\.[^/.]+$/, '') ||
    'Dokumen Pendukung'

  return prisma.employeeDocument.create({
    data: {
      employeeId: employee.id,
      documentType: docType,
      title,
      description: input.description?.trim() || null,
      fileName: saved.fileName,
      fileUrl: saved.fileUrl,
      fileSize: saved.fileSize,
      mimeType: saved.mimeType,
      status: EmployeeDocumentStatus.NEW,
      uploadedById: input.uploadedById ?? null
    }
  })
}

export async function patchEmployeeDocumentService(
  prisma: PrismaClient,
  employeeId: string,
  docId: string,
  input: {
    status?: string
    title?: string
    description?: string | null
    rejectionReason?: string | null
    actorUserId?: string | null
  }
) {
  const employee = await resolveEmployeeRecord(prisma, employeeId)
  if (!employee) {
    throw new EmployeeDocumentServiceError(
      'Data pegawai tidak ditemukan.',
      404
    )
  }

  const existing = await prisma.employeeDocument.findFirst({
    where: {
      employeeId: employee.id,
      OR: [{ id: docId }, { publicId: docId }]
    }
  })

  if (!existing) {
    throw new EmployeeDocumentServiceError('Dokumen tidak ditemukan.', 404)
  }

  const nextStatus = input.status
    ? normalizeEmployeeDocumentStatus(input.status)
    : existing.status
  const isVerified = nextStatus === EmployeeDocumentStatus.VERIFIED
  const isRejected = nextStatus === EmployeeDocumentStatus.REJECTED

  return prisma.employeeDocument.update({
    where: { id: existing.id },
    data: {
      status: nextStatus,
      ...(typeof input.title === 'string' && input.title.trim()
        ? { title: input.title.trim() }
        : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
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

export async function replaceEmployeeDocumentService(
  prisma: PrismaClient,
  employeeId: string,
  docId: string,
  input: {
    file: File
    title?: string
    description?: string | null
    uploadedById?: string | null
  }
) {
  const employee = await resolveEmployeeRecord(prisma, employeeId)
  if (!employee) {
    throw new EmployeeDocumentServiceError(
      'Data pegawai tidak ditemukan.',
      404
    )
  }

  const existing = await prisma.employeeDocument.findFirst({
    where: {
      employeeId: employee.id,
      OR: [{ id: docId }, { publicId: docId }]
    }
  })

  if (!existing) {
    throw new EmployeeDocumentServiceError('Dokumen tidak ditemukan.', 404)
  }

  const saved = await saveEmployeeFileToDisk(input.file, 'employee-documents')
  const oldFileUrl = existing.fileUrl

  const updated = await prisma.employeeDocument.update({
    where: { id: existing.id },
    data: {
      title: (input.title || '').trim() || existing.title,
      description:
        input.description !== undefined ? input.description : existing.description,
      fileName: saved.fileName,
      fileUrl: saved.fileUrl,
      fileSize: saved.fileSize,
      mimeType: saved.mimeType,
      status: EmployeeDocumentStatus.NEW,
      rejectionReason: null,
      verifiedById: null,
      verifiedAt: null,
      ...(input.uploadedById !== undefined
        ? { uploadedById: input.uploadedById }
        : {})
    }
  })

  await removeEmployeeFileIfLocal(oldFileUrl)

  return updated
}

export async function deleteEmployeeDocumentService(
  prisma: PrismaClient,
  employeeId: string,
  docId: string
) {
  const employee = await resolveEmployeeRecord(prisma, employeeId)
  if (!employee) {
    throw new EmployeeDocumentServiceError(
      'Data pegawai tidak ditemukan.',
      404
    )
  }

  const existing = await prisma.employeeDocument.findFirst({
    where: {
      employeeId: employee.id,
      OR: [{ id: docId }, { publicId: docId }]
    }
  })

  if (!existing) {
    throw new EmployeeDocumentServiceError('Dokumen tidak ditemukan.', 404)
  }

  await prisma.employeeDocument.delete({
    where: { id: existing.id }
  })

  await removeEmployeeFileIfLocal(existing.fileUrl)
}
