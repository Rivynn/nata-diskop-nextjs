import { NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import {
  deleteTrainingService,
  getTrainingByIdService,
  TrainingServiceError,
  updateTrainingQuickActionService,
  updateTrainingService
} from '@/services/training.service'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const hasQuickFlagPayload = (body: Record<string, unknown>): boolean => {
  if (
    body.action === 'toggle_featured' ||
    body.action === 'toggle_publish' ||
    body.action === 'update_flags'
  ) {
    return true
  }

  const flagKeys = ['featured', 'isFeatured', 'isPublished']
  const hasFlagKey = flagKeys.some(key => key in body)
  const nonMetaKeys = Object.keys(body).filter(
    key => !['actorId', 'actorName', 'action'].includes(key)
  )

  return hasFlagKey && nonMetaKeys.length <= 2
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const cleanId = id?.trim()

    if (!cleanId) {
      return NextResponse.json(
        { success: false, message: 'ID program pelatihan tidak valid.' },
        { status: 400 }
      )
    }

    const data = await getTrainingByIdService(prisma, cleanId)

    return NextResponse.json({ success: true, data }, { status: 200 })
  } catch (err) {
    const status = err instanceof TrainingServiceError ? err.statusCode : 500

    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Gagal memuat detail program pelatihan.'
      },
      { status }
    )
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const cleanId = id?.trim()

    if (!cleanId) {
      return NextResponse.json(
        { success: false, message: 'ID program pelatihan tidak valid.' },
        { status: 400 }
      )
    }

    const rawBody = await request.json().catch(() => null)

    if (!isRecord(rawBody)) {
      return NextResponse.json(
        { success: false, message: 'Payload permintaan tidak valid.' },
        { status: 400 }
      )
    }

    const updated = hasQuickFlagPayload(rawBody)
      ? await updateTrainingQuickActionService(prisma, cleanId, rawBody)
      : await updateTrainingService(prisma, cleanId, rawBody)

    return NextResponse.json(
      {
        success: true,
        message: 'Program pelatihan berhasil diperbarui.',
        data: updated
      },
      { status: 200 }
    )
  } catch (err) {
    const status = err instanceof TrainingServiceError ? err.statusCode : 500

    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Gagal memperbarui program pelatihan.'
      },
      { status }
    )
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const cleanId = id?.trim()

    if (!cleanId) {
      return NextResponse.json(
        { success: false, message: 'ID program pelatihan tidak valid.' },
        { status: 400 }
      )
    }

    const rawBody = await request.json().catch(() => ({}))
    const body = isRecord(rawBody) ? rawBody : {}

    const actorId =
      typeof body.actorId === 'string' && body.actorId.trim()
        ? body.actorId.trim()
        : null

    const actorName =
      typeof body.actorName === 'string' && body.actorName.trim()
        ? body.actorName.trim()
        : null

    const deleted = await deleteTrainingService(prisma, cleanId, {
      actorId,
      actorName
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Program pelatihan berhasil dihapus.',
        data: deleted
      },
      { status: 200 }
    )
  } catch (err) {
    const status = err instanceof TrainingServiceError ? err.statusCode : 500

    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Gagal menghapus program pelatihan.'
      },
      { status }
    )
  }
}
