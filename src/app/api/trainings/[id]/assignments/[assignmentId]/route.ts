import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  AssignmentServiceError,
  TrainingAssignmentsService
} from '@/services/training-assignments.service'

type RouteContext = {
  params: Promise<{ id: string; assignmentId: string }>
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id, assignmentId } = await context.params
    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Payload pembaruan tugas tidak valid.' },
        { status: 400 }
      )
    }

    const data = await TrainingAssignmentsService.updateAssignment(
      userId,
      id,
      assignmentId,
      body as Parameters<typeof TrainingAssignmentsService.updateAssignment>[3]
    )

    return NextResponse.json({
      success: true,
      message: 'Tugas pelatihan berhasil diperbarui.',
      data
    })
  } catch (error) {
    const status = error instanceof AssignmentServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memperbarui tugas.'
      },
      { status }
    )
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id, assignmentId } = await context.params
    const data = await TrainingAssignmentsService.deleteAssignment(userId, id, assignmentId)

    return NextResponse.json({
      success: true,
      message: 'Tugas pelatihan berhasil dihapus.',
      data
    })
  } catch (error) {
    const status = error instanceof AssignmentServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal menghapus tugas.'
      },
      { status }
    )
  }
}
