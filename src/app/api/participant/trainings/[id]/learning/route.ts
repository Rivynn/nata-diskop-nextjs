import { NextRequest, NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ParticipantLearningService } from '@/services/participant/participantLearning.service'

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
    const result = await ParticipantLearningService.getWorkspaceForUser(userId, id)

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
    console.error('GET /api/participant/trainings/[id]/learning error:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal memuat workspace pembelajaran.' },
      { status: 500 }
    )
  }
}
