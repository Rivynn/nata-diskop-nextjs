import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  deleteInstructorDetailService,
  getInstructorDetailService,
  InstructorDetailError
} from '@/services/instructor-detail.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    await getAuthenticatedUserId(request)
    const { id } = await context.params
    const detail = await getInstructorDetailService(prisma, id)

    return NextResponse.json({
      success: true,
      data: detail
    })
  } catch (error) {
    if (error instanceof InstructorDetailError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[GET /api/admin/instructors/[id]/detail]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat detail pelatih' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const currentUserId = await getAuthenticatedUserId(request)
    const { id } = await context.params
    const deleted = await deleteInstructorDetailService(prisma, id, currentUserId)

    return NextResponse.json({
      success: true,
      message: 'Data pelatih berhasil dihapus',
      data: deleted
    })
  } catch (error) {
    if (error instanceof InstructorDetailError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[DELETE /api/admin/instructors/[id]/detail]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal menghapus data pelatih' },
      { status: 500 }
    )
  }
}
