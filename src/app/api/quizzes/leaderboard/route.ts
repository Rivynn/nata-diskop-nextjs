import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { QuizArenaService, QuizArenaServiceError } from '@/services/quiz-arena.service'

export async function GET(request: Request) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const url = new URL(request.url)
    const scope = url.searchParams.get('scope') === 'TRAINING' ? 'TRAINING' : 'GLOBAL'
    const trainingId = url.searchParams.get('trainingId') || undefined

    const data = await QuizArenaService.getGamificationLeaderboard(userId, { scope, trainingId })

    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    const status = error instanceof QuizArenaServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memuat papan peringkat.'
      },
      { status }
    )
  }
}
