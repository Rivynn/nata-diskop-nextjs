import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import {
  getAuthenticatedSession,
  SessionAuthError
} from '@/libs/auth-session'
import { prisma } from '@/libs/prisma'
import { ActivityLogService } from '@/services/activity-log.service'
import { TrainingServiceError } from '@/services/training.service'
import {
  getTrainingDetailService,
  updateTrainingDetailActionService
} from '@/services/training-detail.service'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthenticatedSession(request)
    if (!session?.userId) {
      throw new SessionAuthError('Sesi berakhir. Silakan masuk kembali.', 401)
    }

    const { id } = await context.params
    const cleanId = id?.trim()

    if (!cleanId) {
      return NextResponse.json(
        { success: false, message: 'ID atau slug pelatihan tidak valid.' },
        { status: 400 }
      )
    }

    const data = await getTrainingDetailService(prisma, cleanId)

    if (!data) {
      return NextResponse.json(
        { success: false, message: 'Data pelatihan tidak ditemukan.' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true, data }, { status: 200 })
  } catch (err) {
    if (err instanceof SessionAuthError) {
      return NextResponse.json(
        { success: false, message: err.message },
        { status: err.status }
      )
    }
    const status = err instanceof TrainingServiceError ? err.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Gagal memuat detail pelatihan.'
      },
      { status }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthenticatedSession(request)
    if (!session?.userId) {
      throw new SessionAuthError('Sesi berakhir. Silakan masuk kembali.', 401)
    }

    const { id } = await context.params
    const cleanId = id?.trim()

    if (!cleanId) {
      return NextResponse.json(
        { success: false, message: 'ID atau slug pelatihan tidak valid.' },
        { status: 400 }
      )
    }

    const body = await request.json().catch(() => null)
    if (!isRecord(body)) {
      return NextResponse.json(
        { success: false, message: 'Payload permintaan tidak valid.' },
        { status: 400 }
      )
    }

    const actor = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true, fullName: true }
    })

    const data = await updateTrainingDetailActionService(prisma, cleanId, {
      ...body,
      actorId: actor?.id ?? session.userId,
      actorName: actor?.fullName || String(body.actorName || 'Administrator')
    })

    if (!data) {
      return NextResponse.json(
        { success: false, message: 'Data pelatihan tidak ditemukan.' },
        { status: 404 }
      )
    }

    await ActivityLogService.record({
      userId: actor?.id ?? session.userId,
      actorName: actor?.fullName ?? 'Administrator',
      module: 'TRAINING_DETAIL',
      action: String(body.action || 'UPDATE_TRAINING_DETAIL'),
      description: `Memperbarui detail pelatihan "${data.title}" (${String(body.action || 'pengaturan')}).`,
      targetType: 'Training',
      targetId: data.id,
      targetName: data.title,
      status: 'SUCCESS'
    }).catch(() => undefined)

    return NextResponse.json({ success: true, data }, { status: 200 })
  } catch (err) {
    if (err instanceof SessionAuthError) {
      return NextResponse.json(
        { success: false, message: err.message },
        { status: err.status }
      )
    }
    const status = err instanceof TrainingServiceError ? err.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Gagal memperbarui detail pelatihan.'
      },
      { status }
    )
  }
}
