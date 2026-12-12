import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  AssignmentServiceError,
  TrainingAssignmentsService
} from '@/services/training-assignments.service'

type RouteContext = {
  params: Promise<{ id: string; assignmentId: string }>
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id, assignmentId } = await context.params
    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object' || !(body as { participantId?: string }).participantId) {
      return NextResponse.json(
        { success: false, message: 'ID peserta wajib diisi.' },
        { status: 400 }
      )
    }

    const data = await TrainingAssignmentsService.gradeSubmission(
      userId,
      id,
      assignmentId,
      body as Parameters<typeof TrainingAssignmentsService.gradeSubmission>[3]
    )

    return NextResponse.json({
      success: true,
      message: 'Nilai tugas peserta berhasil disimpan dan disinkronkan ke penilaian global.',
      data
    })
  } catch (error) {
    const status = error instanceof AssignmentServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal menyimpan nilai tugas.'
      },
      { status }
    )
  }
}
