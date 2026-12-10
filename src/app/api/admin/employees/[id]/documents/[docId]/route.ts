import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  deleteEmployeeDocumentService,
  EmployeeDocumentServiceError,
  patchEmployeeDocumentService,
  replaceEmployeeDocumentService
} from '@/services/employee-document.service'

type RouteContext = {
  params: Promise<{ id: string; docId: string }>
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const currentUserId = await getAuthenticatedUserId(request)
    const { id, docId } = await context.params
    const contentType = request.headers.get('content-type') || ''

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData()
      const file = formData.get('file')

      if (!(file instanceof File) || file.size === 0) {
        return NextResponse.json(
          { success: false, message: 'File pengganti wajib diunggah' },
          { status: 400 }
        )
      }

      const updated = await replaceEmployeeDocumentService(prisma, id, docId, {
        file,
        title: String(formData.get('title') || ''),
        description: formData.get('description')
          ? String(formData.get('description'))
          : null,
        uploadedById: currentUserId
      })

      return NextResponse.json({
        success: true,
        message: 'File dokumen berhasil diperbarui',
        data: updated
      })
    }

    const body = (await request.json().catch(() => ({}))) as {
      status?: string
      title?: string
      description?: string | null
      rejectionReason?: string | null
    }

    const updated = await patchEmployeeDocumentService(prisma, id, docId, {
      ...body,
      actorUserId: currentUserId
    })

    return NextResponse.json({
      success: true,
      message: 'Status dokumen berhasil diperbarui',
      data: updated
    })
  } catch (error) {
    if (error instanceof EmployeeDocumentServiceError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[PATCH /api/admin/employees/[id]/documents/[docId]]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui dokumen' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    await getAuthenticatedUserId(request)
    const { id, docId } = await context.params
    await deleteEmployeeDocumentService(prisma, id, docId)

    return NextResponse.json({
      success: true,
      message: 'Dokumen berhasil dihapus'
    })
  } catch (error) {
    if (error instanceof EmployeeDocumentServiceError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[DELETE /api/admin/employees/[id]/documents/[docId]]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal menghapus dokumen' },
      { status: 500 }
    )
  }
}
