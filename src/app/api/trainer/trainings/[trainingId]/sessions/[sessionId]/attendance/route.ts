import { NextResponse } from 'next/server'

import type { AttendanceCheckInMethod } from '@/generated/prisma/client'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import { TrainerTrainingSessionsService } from '@/services/trainer/training-sessions.service'

type RouteContext = {
  params: Promise<{ trainingId: string; sessionId: string }>
}

const VALID_ATTENDANCE_STATUSES = ['PRESENT', 'LATE', 'EXCUSED', 'ABSENT'] as const
type ValidAttendanceStatus = (typeof VALID_ATTENDANCE_STATUSES)[number]

const VALID_METHODS: AttendanceCheckInMethod[] = [
  'MANUAL_TRAINER',
  'SELF_CHECKIN',
  'QR_CODE',
  'FACE_RECOGNITION'
]

export async function POST(request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { trainingId, sessionId } = await context.params
    const body = await request.json()

    if (body?.action === 'MARK_ALL_PRESENT') {
      const result = await TrainerTrainingSessionsService.markAllPresent(
        userId,
        trainingId,
        sessionId
      )

      return NextResponse.json(result, { status: result.statusCode })
    }

    if (body?.action === 'RESET_ALL' || body?.action === 'RESET_PARTICIPANT') {
      const result = await TrainerTrainingSessionsService.resetAttendance(
        userId,
        trainingId,
        sessionId,
        {
          participantId:
            body?.action === 'RESET_PARTICIPANT' && typeof body?.participantId === 'string'
              ? body.participantId
              : null
        }
      )

      return NextResponse.json(result, { status: result.statusCode })
    }

    const participantId = typeof body?.participantId === 'string' ? body.participantId.trim() : ''
    const status = body?.status as ValidAttendanceStatus

    if (!participantId || !VALID_ATTENDANCE_STATUSES.includes(status)) {
      return NextResponse.json(
        { success: false, message: 'Peserta atau status kehadiran tidak valid.' },
        { status: 400 }
      )
    }

    const method = VALID_METHODS.includes(body?.method)
      ? (body.method as AttendanceCheckInMethod)
      : 'MANUAL_TRAINER'

    const result = await TrainerTrainingSessionsService.upsertAttendance(
      userId,
      trainingId,
      sessionId,
      {
        participantId,
        status,
        method,
        notes: body?.notes ?? null
      }
    )

    return NextResponse.json(result, { status: result.statusCode })
  } catch (error) {
    console.error(
      'POST /api/trainer/trainings/[trainingId]/sessions/[sessionId]/attendance error:',
      error
    )
    return NextResponse.json(
      { success: false, message: 'Gagal menyimpan status kehadiran.' },
      { status: 500 }
    )
  }
}
