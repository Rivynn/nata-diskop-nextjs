import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  AssignmentServiceError,
  TrainingAssignmentsService
} from '@/services/training-assignments.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id } = await context.params
    const data = await TrainingAssignmentsService.getParticipantTasksData(userId, id)

    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    const status = error instanceof AssignmentServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memuat daftar tugas.'
      },
      { status }
    )
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id } = await context.params
    const body = (await request.json().catch(() => null)) as
      | (Record<string, unknown> & { assignmentId?: string })
      | null

    if (!body?.assignmentId) {
      return NextResponse.json(
        { success: false, message: 'ID tugas wajib diisi.' },
        { status: 400 }
      )
    }

    const data = await TrainingAssignmentsService.submitParticipantTask(
      userId,
      id,
      String(body.assignmentId),
      body as Parameters<typeof TrainingAssignmentsService.submitParticipantTask>[3]
    )

    return NextResponse.json({
      success: true,
      message: 'Jawaban tugas berhasil dikirim.',
      data
    })
  } catch (error) {
    const status = error instanceof AssignmentServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal mengumpulkan tugas.'
      },
      { status }
    )
  }
}
