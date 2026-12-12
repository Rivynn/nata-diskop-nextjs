import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { QuizArenaServiceError } from '@/services/quiz-arena.service'
import { QuizRoomService } from '@/services/quiz-room.service'

type RouteContext = {
  params: Promise<{ id: string; arenaId: string; roomId: string }>
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id, arenaId, roomId } = await context.params
    const body = (await request.json().catch(() => null)) as { allowSoloOverride?: boolean } | null
    const data = await QuizRoomService.startRoom(
      userId,
      id,
      arenaId,
      roomId,
      Boolean(body?.allowSoloOverride)
    )

    return NextResponse.json({
      success: true,
      message: 'Permainan dimulai!',
      data
    })
  } catch (error) {
    const status = error instanceof QuizArenaServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memulai permainan.'
      },
      { status }
    )
  }
}
