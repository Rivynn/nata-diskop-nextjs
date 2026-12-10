import { NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import {
  deleteInstructorDocumentService,
  InstructorDocumentServiceError,
  patchInstructorDocumentService,
  replaceInstructorDocumentService
} from '@/services/instructor-document.service'

type Context = {
  params: Promise<{ id: string; docId: string }>
}

const VALID_STATUSES = new Set(['NEW', 'VERIFIED', 'REJECTED', 'PENDING', 'APPROVED', 'DECLINED'])

export async function PATCH(req: Request, context: Context) {
  try {
    const { id, docId } = await context.params
    const body = await req.json().catch(() => ({}))

    const rawStatus =
      typeof body?.status === 'string' ? body.status.trim().toUpperCase() : undefined
    if (rawStatus && !VALID_STATUSES.has(rawStatus)) {
      return NextResponse.json(
        { success: false, message: 'Status dokumen tidak valid.' },
        { status: 400 }
      )
    }

    const data = await patchInstructorDocumentService(prisma, id, docId, {
      status: rawStatus,
      title: typeof body?.title === 'string' ? body.title : undefined,
      description: body?.description !== undefined ? body.description : undefined,
      rejectionReason:
        body?.rejectionReason !== undefined ? body.rejectionReason : undefined
    })

    return NextResponse.json(
      { success: true, data, message: 'Status dokumen berhasil diperbarui.' },
      { status: 200 }
    )
  } catch (error) {
    if (error instanceof InstructorDocumentServiceError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    const message =
      error instanceof Error ? error.message : 'Gagal memperbarui dokumen pelatih.'
    return NextResponse.json({ success: false, message }, { status: 500 })
  }
}

export async function PUT(req: Request, context: Context) {
  try {
    const { id, docId } = await context.params
    const formData = await req.formData()

    const fileEntry = formData.get('file')
    if (!(fileEntry instanceof File)) {
      return NextResponse.json(
        { success: false, message: 'File baru wajib dipilih untuk mengganti dokumen.' },
        { status: 400 }
      )
    }

    const title = String(formData.get('title') || '').trim()
    const descriptionEntry = formData.get('description')
    const description = descriptionEntry !== null ? String(descriptionEntry) : undefined

    const data = await replaceInstructorDocumentService(prisma, id, docId, {
      file: fileEntry,
      title,
      description
    })

    return NextResponse.json(
      { success: true, data, message: 'Dokumen berhasil diganti.' },
      { status: 200 }
    )
  } catch (error) {
    if (error instanceof InstructorDocumentServiceError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    const message =
      error instanceof Error ? error.message : 'Gagal mengganti dokumen pelatih.'
    return NextResponse.json({ success: false, message }, { status: 500 })
  }
}

export async function DELETE(_req: Request, context: Context) {
  try {
    const { id, docId } = await context.params

    await deleteInstructorDocumentService(prisma, id, docId)

    return NextResponse.json(
      { success: true, message: 'Dokumen berhasil dihapus.' },
      { status: 200 }
    )
  } catch (error) {
    if (error instanceof InstructorDocumentServiceError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    const message =
      error instanceof Error ? error.message : 'Gagal menghapus dokumen pelatih.'
    return NextResponse.json({ success: false, message }, { status: 500 })
  }
}
