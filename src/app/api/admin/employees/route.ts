import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  createEmployeeService,
  EmployeeServiceError,
  listEmployeesService,
  type EmployeeUpsertInput
} from '@/services/employee.service'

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

  if (parsed.slotFiles) {
    for (const [slotKey, file] of Object.entries(parsed.slotFiles)) {
      if (file instanceof File && file.size > 0) {
        files.set(`doc_${slotKey}`, file)
      }
    }
  }

  if (Array.isArray(parsed.additionalFiles)) {
    parsed.additionalFiles.forEach((file, idx) => {
      if (file instanceof File && file.size > 0) {
        files.set(`additional_${idx}`, file)
      }
    })
  }

  return files
}

export async function GET(request: NextRequest) {
  try {
    await getAuthenticatedUserId(request)
    const data = await listEmployeesService(prisma)

    return NextResponse.json({ success: true, data })
  } catch (error) {
    if (error instanceof EmployeeServiceError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[GET /api/admin/employees]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat data pegawai' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const currentUserId = await getAuthenticatedUserId(request)
    const parsed = await parseEmployeeFormRequest(request)
    const files = buildFilesMap(parsed)
    const created = await createEmployeeService(prisma, parsed, files, currentUserId)

    return NextResponse.json(
      {
        success: true,
        message: 'Data pegawai berhasil ditambahkan',
        data: created
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof EmployeeServiceError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[POST /api/admin/employees]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal menambahkan data pegawai' },
      { status: 500 }
    )
  }
}
