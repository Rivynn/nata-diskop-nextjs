import { NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import {
  createInstructorDocumentService,
  InstructorDocumentServiceError
} from '@/services/instructor-document.service'

type Context = {
  params: Promise<{ id: string }>
}

export async function POST(req: Request, context: Context) {
  try {
    const { id } = await context.params
    const formData = await req.formData()

    const fileEntry = formData.get('file')
    if (!(fileEntry instanceof File)) {
      return NextResponse.json(
        { success: false, message: 'File dokumen wajib diunggah.' },
        { status: 400 }
      )
    }

    const title = String(formData.get('title') || '').trim()
    const description = String(formData.get('description') || '').trim() || undefined
    const documentType = String(formData.get('documentType') || formData.get('key') || '').trim()

    const data = await createInstructorDocumentService(prisma, id, {
      file: fileEntry,
      title,
      description,
      documentType
    })

    return NextResponse.json(
      { success: true, data, message: 'Dokumen berhasil ditambahkan.' },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof InstructorDocumentServiceError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    const message =
      error instanceof Error ? error.message : 'Gagal mengunggah dokumen pelatih.'
    return NextResponse.json({ success: false, message }, { status: 500 })
  }
}
