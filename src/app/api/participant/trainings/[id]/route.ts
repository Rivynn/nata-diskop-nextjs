import { NextRequest, NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ParticipantTrainingDetailService } from '@/services/participant/participantTrainingDetail.service'

type Context = {
  params: Promise<{ id: string }>
}

export async function GET(_req: NextRequest, context: Context) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id } = await context.params
    const result = await ParticipantTrainingDetailService.getDetailForUser(userId, id)

    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        data: result.data
      },
      {
        status: result.statusCode,
        headers: { 'Cache-Control': 'no-store, max-age=0' }
      }
    )
  } catch (error) {
    console.error('GET /api/participant/trainings/[id] error:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal memuat detail pelatihan.' },
      { status: 500 }
    )
  }
}
