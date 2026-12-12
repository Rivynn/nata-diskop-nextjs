import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { TrainerTrainingAssessmentsService } from '@/services/trainer/training-assessments.service'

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

    const result = await TrainerTrainingAssessmentsService.saveParticipantAssessment(
      userId,
      trainingId,
      participantId,
      {
        taskScore: body?.taskScore ?? 0,
        examScore: body?.examScore ?? 0,
        practiceScore: body?.practiceScore ?? 0,
        feedback: body?.feedback ?? null,
        useAutoTaskScore: Boolean(body?.useAutoTaskScore),
        finalScoreSource: body?.finalScoreSource === 'MANUAL' ? 'MANUAL' : 'AUTO',
        manualFinalScore:
          body?.manualFinalScore !== undefined && body?.manualFinalScore !== null
            ? Number(body.manualFinalScore)
            : null,
        manualOverrideReason: body?.manualOverrideReason ?? null
      }
    )

    return NextResponse.json(result, { status: result.statusCode })
  } catch (error) {
    console.error(
      'PATCH /api/trainer/trainings/[trainingId]/assessments/[participantId] error:',
      error
    )
    return NextResponse.json(
      { success: false, message: 'Gagal menyimpan nilai peserta.' },
      { status: 500 }
    )
  }
}
