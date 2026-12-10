import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { TrainerTrainingEvaluationsService } from '@/services/trainer/training-evaluations.service'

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
    const result =
      await TrainerTrainingEvaluationsService.getEvaluationsByUserAndTrainingId(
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
      { success: true, data: result.data },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    console.error('GET /api/trainer/trainings/[trainingId]/evaluations error:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal memuat hasil evaluasi pelatihan.' },
      { status: 500 }
    )
  }
}
