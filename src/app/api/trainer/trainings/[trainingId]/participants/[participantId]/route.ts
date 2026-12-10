import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { TrainerTrainingParticipantsService } from '@/services/trainer/training-participants.service'

type RouteContext = {
  params: Promise<{ trainingId: string; participantId: string }>
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { trainingId, participantId } = await context.params
    const body = await request.json()

    const result = await TrainerTrainingParticipantsService.updateParticipant(
      userId,
      trainingId,
      participantId,
      {
        attendanceStatus: body?.attendanceStatus,
        taskScore: body?.taskScore,
        examScore: body?.examScore,
        practiceScore: body?.practiceScore,
        feedback: body?.feedback
      }
    )

    return NextResponse.json(result, { status: result.statusCode })
  } catch (error) {
    console.error(
      'PATCH /api/trainer/trainings/[trainingId]/participants/[participantId] error:',
      error
    )
    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui data peserta.' },
      { status: 500 }
    )
  }
}
