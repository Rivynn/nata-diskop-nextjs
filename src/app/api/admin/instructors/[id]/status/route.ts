import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  InstructorDetailError,
  updateInstructorStatusService
} from '@/services/instructor-detail.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const currentUserId = await getAuthenticatedUserId(request)
    const { id } = await context.params
    const body = (await request.json().catch(() => ({}))) as {
      action?: 'activate' | 'deactivate'
      isActive?: boolean
    }

    const resolvedAction: 'activate' | 'deactivate' =
      body.action === 'activate' || body.action === 'deactivate'
        ? body.action
        : body.isActive === true
          ? 'activate'
          : 'deactivate'

    const updated = await updateInstructorStatusService(
      prisma,
      id,
      resolvedAction,
      currentUserId
    )

    return NextResponse.json({
      success: true,
      message: updated.isActive
        ? 'Status pelatih berhasil diaktifkan'
        : 'Status pelatih berhasil dinonaktifkan',
      data: updated
    })
  } catch (error) {
    if (error instanceof InstructorDetailError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[PATCH /api/admin/instructors/[id]/status]', error)
    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui status pelatih' },
      { status: 500 }
    )
  }
}
