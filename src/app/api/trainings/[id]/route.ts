import { NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import {
  deleteTrainingService,
  getTrainingByIdService,
  TrainingServiceError,
  updateTrainingService
} from '@/services/training.service'

type Context = {
  params: Promise<{ id: string }>
}

export async function GET(_request: Request, context: Context) {
  try {
    const { id } = await context.params
    const data = await getTrainingByIdService(prisma, id)
    return NextResponse.json({
      success: true,
      data
    })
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

export async function PATCH(request: Request, context: Context) {
  try {
    const { id } = await context.params
    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Payload permintaan tidak valid.' },
        { status: 400 }
      )
    }

    const updated = await updateTrainingService(prisma, id, body)
    return NextResponse.json({
      success: true,
      message: 'Program pelatihan berhasil diperbarui.',
      data: updated
    })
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

export async function DELETE(request: Request, context: Context) {
  try {
    const { id } = await context.params
    const body = await request.json().catch(() => ({}))
    const result = await deleteTrainingService(prisma, id, {
      actorId: body?.actorId ?? null,
      actorName: body?.actorName ?? 'Administrator'
    })

    return NextResponse.json({
      success: true,
      message: 'Program pelatihan berhasil dihapus.',
      data: result
    })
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
