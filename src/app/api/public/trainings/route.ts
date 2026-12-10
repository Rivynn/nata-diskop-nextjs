import { NextResponse } from 'next/server'

import { PublicTrainingService } from '@/services/public-training.service'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)

    const data = await PublicTrainingService.listPublicTrainings({
      search: searchParams.get('search') ?? undefined,
      category: searchParams.get('category') ?? undefined,
      mode: searchParams.get('mode') ?? undefined,
      level: searchParams.get('level') ?? undefined,
      status: searchParams.get('status') ?? undefined,
      certificateOnly: searchParams.get('certificateOnly') === 'true'
    })

    return NextResponse.json({
      success: true,
      data
    })
  } catch (error) {
    console.error('GET /api/public/trainings error:', error)

    return NextResponse.json(
      {
        success: false,
        message: 'Gagal memuat data pelatihan publik.'
      },
      { status: 500 }
    )
  }
}
