import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { TrainerTrainingParticipantsService } from '@/services/trainer/training-participants.service'

type RouteContext = {
  params: Promise<{ trainingId: string }>
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { trainingId } = await context.params
    const result = await TrainerTrainingParticipantsService.getParticipantsByUserAndTrainingId(
      userId,
      trainingId
    )

    if (!result.success) {
      return NextResponse.json(
        { success: false, message: result.message },
        { status: result.statusCode }
      )
    }

    return NextResponse.json(
      { success: true, currentUserId: userId, data: result.data },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    console.error('GET /api/trainer/trainings/[trainingId]/participants error:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal memuat daftar peserta pelatihan.' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { trainingId } = await context.params
    const body = await request.json()

    const result = await TrainerTrainingParticipantsService.bulkUpdateParticipants(
      userId,
      trainingId,
      Array.isArray(body?.participantIds) ? body.participantIds : [],
      {
        attendanceStatus: body?.attendanceStatus
      }
    )

    return NextResponse.json(result, { status: result.statusCode })
  } catch (error) {
    console.error('PATCH /api/trainer/trainings/[trainingId]/participants error:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui status peserta secara massal.' },
      { status: 500 }
    )
  }
}
