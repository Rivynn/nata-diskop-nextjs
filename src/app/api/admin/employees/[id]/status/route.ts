import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  deleteEmployeeService,
  EmployeeServiceError,
  getEmployeeDetailService,
  updateEmployeeService,
  type EmployeeUpsertInput
} from '@/services/employee.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

const EMPLOYEE_DOC_KEYS = [
  'ktp',
  'appointment',
  'contract',
  'assignment',
  'internship_letter',
  'acceptance_letter',
  'education'
] as const

async function parseEmployeeFormRequest(
  request: NextRequest
): Promise<EmployeeUpsertInput & {
  slotFiles?: Record<string, File>
  additionalFiles?: File[]
}> {
  const contentType = request.headers.get('content-type') || ''

  if (contentType.includes('multipart/form-data')) {
    const formData = await request.formData()
    const rawPayload = formData.get('payload')

    const parsed =
      typeof rawPayload === 'string'
        ? (JSON.parse(rawPayload) as EmployeeUpsertInput)
        : ({} as EmployeeUpsertInput)

    const slotFiles: Record<string, File> = {}

    for (const key of EMPLOYEE_DOC_KEYS) {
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

  return (await request.json()) as EmployeeUpsertInput
}

function buildFilesMap(
  parsed: EmployeeUpsertInput & {
    slotFiles?: Record<string, File>
    additionalFiles?: File[]
  }
): Map<string, File> {
  const files = new Map<string, File>()
  let idx = 0

  if (parsed.slotFiles) {
    for (const file of Object.values(parsed.slotFiles)) {
      if (file instanceof File && file.size > 0) {
        files.set(`file_${idx}`, file)
        idx += 1
      }
    }
  }

  if (Array.isArray(parsed.additionalFiles)) {
    for (const file of parsed.additionalFiles) {
      if (file instanceof File && file.size > 0) {
        files.set(`file_${idx}`, file)
        idx += 1
      }
    }
  }

  return files
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    await getAuthenticatedUserId(request)
    const { id } = await context.params
    const data = await getEmployeeDetailService(prisma, id)

    return NextResponse.json({ success: true, data })
  } catch (error) {
    if (error instanceof EmployeeServiceError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[GET /api/admin/employees/[id]]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat detail pegawai' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const currentUserId = await getAuthenticatedUserId(request)
    const { id } = await context.params
    const parsed = await parseEmployeeFormRequest(request)
    const files = buildFilesMap(parsed)
    const updated = await updateEmployeeService(
      prisma,
      id,
      parsed,
      files,
      currentUserId
    )

    return NextResponse.json({
      success: true,
      message: 'Data pegawai berhasil diperbarui',
      data: updated
    })
  } catch (error) {
    if (error instanceof EmployeeServiceError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[PATCH /api/admin/employees/[id]]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui data pegawai' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const currentUserId = await getAuthenticatedUserId(request)
    const { id } = await context.params
    await deleteEmployeeService(prisma, id, currentUserId)

    return NextResponse.json({
      success: true,
      message: 'Data pegawai berhasil dihapus'
    })
  } catch (error) {
    if (error instanceof EmployeeServiceError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[DELETE /api/admin/employees/[id]]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal menghapus data pegawai' },
      { status: 500 }
    )
  }
}
