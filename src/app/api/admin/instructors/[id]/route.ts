import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  deleteInstructorService,
  getInstructorDetailService,
  getInstructorFormDataService,
  InstructorServiceError,
  toggleInstructorStatusService,
  updateInstructorService,
  type FormDocumentKey,
  type SaveInstructorPayload
} from '@/services/instructor.service'

async function requireAuthUserId(request: NextRequest): Promise<string> {
  try {
    const userId = await getAuthenticatedUserId(request)

    if (!userId) {
      throw new InstructorServiceError('Sesi tidak valid atau belum login', 401)
    }

    return userId
  } catch (err) {
    if (err instanceof InstructorServiceError) throw err

    throw new InstructorServiceError('Sesi tidak valid atau belum login', 401)
  }
}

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

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params

    await requireAuthUserId(request)
    const { searchParams } = new URL(request.url)

    if (searchParams.get('mode') === 'form') {
      const formData = await getInstructorFormDataService(prisma, id)

      return NextResponse.json({ success: true, data: formData })
    }

    const detail = await getInstructorDetailService(prisma, id)

    return NextResponse.json({ success: true, data: detail })
  } catch (error) {
    if (error instanceof InstructorServiceError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[GET /api/admin/instructors/[id]]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat detail pelatih' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const currentUserId = await requireAuthUserId(request)
    const contentType = request.headers.get('content-type') || ''

    if (!contentType.includes('multipart/form-data')) {
      const rawBody = (await request.json().catch(() => ({}))) as Record<string, unknown>
      const hasOnlyStatus =
        typeof rawBody.status === 'string' &&
        (rawBody.status === 'active' || rawBody.status === 'inactive') &&
        rawBody.fullName === undefined

      if (hasOnlyStatus) {
        const result = await toggleInstructorStatusService(
          prisma,
          id,
          rawBody.status as 'active' | 'inactive',
          currentUserId
        )

        return NextResponse.json({
          success: true,
          message: 'Status pelatih berhasil diperbarui',
          data: result
        })
      }

      const updated = await updateInstructorService(
        prisma,
        id,
        rawBody as SaveInstructorPayload,
        currentUserId
      )

      return NextResponse.json({
        success: true,
        message: 'Data pelatih berhasil diperbarui',
        data: updated
      })
    }

    const payload = await parseInstructorFormRequest(request)
    const updated = await updateInstructorService(prisma, id, payload, currentUserId)

    return NextResponse.json({
      success: true,
      message: 'Data pelatih berhasil diperbarui',
      data: updated
    })
  } catch (error) {
    if (error instanceof InstructorServiceError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[PATCH /api/admin/instructors/[id]]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui data pelatih' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const currentUserId = await requireAuthUserId(request)
    const deleted = await deleteInstructorService(prisma, id, currentUserId)

    return NextResponse.json({
      success: true,
      message: 'Data pelatih berhasil dihapus',
      data: deleted
    })
  } catch (error) {
    if (error instanceof InstructorServiceError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[DELETE /api/admin/instructors/[id]]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal menghapus data pelatih' },
      { status: 500 }
    )
  }
}
