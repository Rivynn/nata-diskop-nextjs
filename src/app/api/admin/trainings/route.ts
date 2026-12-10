import { NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import {
  createTrainingService,
  listTrainingsService,
  TrainingServiceError
} from '@/services/training.service'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)

    const data = await listTrainingsService(prisma, {
      search: searchParams.get('search') ?? undefined,
      category: searchParams.get('category') ?? undefined,
      status: searchParams.get('status') ?? undefined,
      featuredOnly: searchParams.get('featuredOnly') === 'true',
      hideCompleted: searchParams.get('hideCompleted') === 'true'
    })

    return NextResponse.json({
      success: true,
      data,
      total: data.length
    })
  } catch (err) {
    const status = err instanceof TrainingServiceError ? err.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Gagal memuat daftar program pelatihan.'
      },
      { status }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Payload permintaan tidak valid.' },
        { status: 400 }
      )
    }

    const created = await createTrainingService(prisma, body)
    return NextResponse.json(
      {
        success: true,
        message: 'Program pelatihan berhasil dibuat.',
        data: created
      },
      { status: 201 }
    )
  } catch (err) {
    const status = err instanceof TrainingServiceError ? err.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Gagal membuat program pelatihan.'
      },
      { status }
    )
  }
}
