import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  createEmployeeDocumentService,
  EmployeeDocumentServiceError
} from '@/services/employee-document.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const currentUserId = await getAuthenticatedUserId(request)
    const { id } = await context.params
    const formData = await request.formData()
    const file = formData.get('file')

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { success: false, message: 'File dokumen wajib diunggah' },
        { status: 400 }
      )
    }

    const created = await createEmployeeDocumentService(prisma, id, {
      file,
      title: String(formData.get('title') || ''),
      description: formData.get('description')
        ? String(formData.get('description'))
        : null,
      documentType: String(formData.get('documentType') || ''),
      key: String(formData.get('key') || ''),
      uploadedById: currentUserId
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Dokumen pegawai berhasil diunggah',
        data: created
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof EmployeeDocumentServiceError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[POST /api/admin/employees/[id]/documents]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal mengunggah dokumen pegawai' },
      { status: 500 }
    )
  }
}
