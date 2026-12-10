import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { TrainerTrainingSessionsService } from '@/services/trainer/training-sessions.service'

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
    const result = await TrainerTrainingSessionsService.getSessionsByUserAndTrainingId(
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
    console.error('GET /api/trainer/trainings/[trainingId]/sessions error:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal memuat sesi dan absensi kelas.' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { trainingId } = await context.params
    const body = await request.json()

    const result = await TrainerTrainingSessionsService.createSession(userId, trainingId, {
      title: body?.title ?? '',
      description: body?.description ?? null,
      sessionDate: body?.sessionDate ?? '',
      location: body?.location ?? null
    })

    return NextResponse.json(result, { status: result.statusCode })
  } catch (error) {
    console.error('POST /api/trainer/trainings/[trainingId]/sessions error:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal menambahkan sesi baru.' },
      { status: 500 }
    )
  }
}
