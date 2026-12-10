import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { TrainerTrainingScheduleService } from '@/services/trainer/training-schedule.service'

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
    const result = await TrainerTrainingScheduleService.getScheduleByUserAndTrainingId(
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
      {
        success: true,
        currentUserId: userId,
        data: result.data
      },
      {
        headers: { 'Cache-Control': 'no-store, max-age=0' }
      }
    )
  } catch (error) {
    console.error('GET /api/trainer/trainings/[trainingId]/schedule error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat jadwal dan materi mengajar.' },
      { status: 500 }
    )
  }
}
