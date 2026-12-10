import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  createInstructorService,
  getInstructorFormOptionsService,
  InstructorServiceError,
  listInstructorsService,
  type FormDocumentKey,
  type SaveInstructorPayload
} from '@/services/instructor.service'

async function parseInstructorFormRequest(
  request: NextRequest
): Promise<SaveInstructorPayload> {
  const contentType = request.headers.get('content-type') || ''

  if (contentType.includes('multipart/form-data')) {
    const formData = await request.formData()
    const rawPayload = formData.get('payload')

    const parsed =
      typeof rawPayload === 'string'
        ? (JSON.parse(rawPayload) as SaveInstructorPayload)
        : ({} as SaveInstructorPayload)

    const slotFiles: Partial<Record<FormDocumentKey, File>> = {}

    for (const key of ['ktp', 'ijazah', 'kompetensi', 'pelatihan'] as FormDocumentKey[]) {
      const file = formData.get(`doc_${key}`)

      if (file instanceof File && file.size > 0) {
        slotFiles[key] = file
      }
    }

    const additionalFiles: File[] = []

    for (const entry of formData.getAll('doc_additional')) {
      if (entry instanceof File && entry.size > 0) {
        additionalFiles.push(entry)
      }
    }

    return {
      ...parsed,
      slotFiles,
      additionalFiles
    }
  }

  return (await request.json()) as SaveInstructorPayload
}

export async function GET(request: NextRequest) {
  try {
    await getAuthenticatedUserId(request)
    const { searchParams } = new URL(request.url)

    if (searchParams.get('options') === '1') {
      const options = await getInstructorFormOptionsService(prisma)

      return NextResponse.json({ success: true, data: options })
    }

    const result = await listInstructorsService(prisma)

    return NextResponse.json(result)
  } catch (error) {
    console.error('[GET /api/admin/instructors]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat data pelatih' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const currentUserId = await getAuthenticatedUserId(request)
    const payload = await parseInstructorFormRequest(request)
    const created = await createInstructorService(prisma, payload, currentUserId)

    return NextResponse.json(
      {
        success: true,
        message: 'Data pelatih berhasil ditambahkan',
        data: created
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof InstructorServiceError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[POST /api/admin/instructors]', error)
    return NextResponse.json(
      { success: false, message: 'Gagal menambahkan data pelatih' },
      { status: 500 }
    )
  }
}
