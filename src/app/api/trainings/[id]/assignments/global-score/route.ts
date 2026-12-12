import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  AssignmentServiceError,
  TrainingAssignmentsService
} from '@/services/training-assignments.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id } = await context.params
    const body = (await request.json().catch(() => null)) as
      | (Record<string, unknown> & { participantId?: string })
      | null

    if (!body?.participantId) {
      return NextResponse.json(
        { success: false, message: 'ID peserta wajib diisi.' },
        { status: 400 }
      )
    }

    const data = await TrainingAssignmentsService.updateParticipantGlobalScore(
      userId,
      id,
      String(body.participantId),
      body as Parameters<typeof TrainingAssignmentsService.updateParticipantGlobalScore>[3]
    )

    return NextResponse.json({
      success: true,
      message: 'Penilaian peserta berhasil diperbarui.',
      data
    })
  } catch (error) {
    const status = error instanceof AssignmentServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memperbarui nilai peserta.'
      },
      { status }
    )
  }
}
