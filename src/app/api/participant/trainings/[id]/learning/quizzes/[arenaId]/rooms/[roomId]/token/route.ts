import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { QuizArenaServiceError } from '@/services/quiz-arena.service'
import { QuizRoomService } from '@/services/quiz-room.service'

type RouteContext = {
  params: Promise<{ id: string; arenaId: string; roomId: string }>
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id, arenaId, roomId } = await context.params
    const data = await QuizRoomService.issueRoomLivekitToken(userId, id, arenaId, roomId)

    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    const status = error instanceof QuizArenaServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal membuat token LiveKit ruangan.'
      },
      { status }
    )
  }
}
