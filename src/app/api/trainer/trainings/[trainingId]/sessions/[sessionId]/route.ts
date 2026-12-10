import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { TrainerTrainingSessionsService } from '@/services/trainer/training-sessions.service'

type RouteContext = {
  params: Promise<{ trainingId: string; sessionId: string }>
}

const VALID_SESSION_STATUSES = ['SCHEDULED', 'ONGOING', 'COMPLETED', 'CANCELLED'] as const
type ValidSessionStatus = (typeof VALID_SESSION_STATUSES)[number]

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { trainingId, sessionId } = await context.params
    const body = await request.json()

    if (body?.action === 'CHANGE_STATUS') {
      const nextStatus = body?.status as ValidSessionStatus

      if (!VALID_SESSION_STATUSES.includes(nextStatus)) {
        return NextResponse.json(
          { success: false, message: 'Status sesi tidak valid.' },
          { status: 400 }
        )
      }

      const attendanceConfig =
        body?.attendanceConfig && typeof body.attendanceConfig === 'object'
          ? {
            openedAt:
              typeof body.attendanceConfig.openedAt === 'string'
                ? body.attendanceConfig.openedAt
                : undefined,
            durationMinutes:
              body.attendanceConfig.durationMinutes === null ||
              typeof body.attendanceConfig.durationMinutes === 'number'
                ? body.attendanceConfig.durationMinutes
                : undefined,
            attendanceCode:
              typeof body.attendanceConfig.attendanceCode === 'string'
                ? body.attendanceConfig.attendanceCode
                : undefined
          }
          : undefined

      const result = await TrainerTrainingSessionsService.updateSessionStatus(
        userId,
        trainingId,
        sessionId,
        nextStatus,
        attendanceConfig
      )

      return NextResponse.json(result, { status: result.statusCode })
    }

    const result = await TrainerTrainingSessionsService.updateSession(
      userId,
      trainingId,
      sessionId,
      {
        title: body?.title ?? '',
        description: body?.description ?? null,
        sessionDate: body?.sessionDate ?? '',
        location: body?.location ?? null,
        status: VALID_SESSION_STATUSES.includes(body?.status)
          ? (body.status as ValidSessionStatus)
          : undefined,
        notes: body?.notes ?? ''
      }
    )

    return NextResponse.json(result, { status: result.statusCode })
  } catch (error) {
    console.error('PATCH /api/trainer/trainings/[trainingId]/sessions/[sessionId] error:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui sesi pertemuan.' },
      { status: 500 }
    )
  }
}
