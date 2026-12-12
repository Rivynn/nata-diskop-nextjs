import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { QuizArenaServiceError } from '@/services/quiz-arena.service'
import { QuizRoomService } from '@/services/quiz-room.service'

type RouteContext = {
  params: Promise<{ id: string; arenaId: string }>
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id, arenaId } = await context.params
    const body = (await request.json().catch(() => null)) as { roomIdOrCode?: string } | null
    if (!body?.roomIdOrCode?.trim()) {
      return NextResponse.json(
        { success: false, message: 'Kode atau ID room wajib diisi.' },
        { status: 400 }
      )
    }

    const data = await QuizRoomService.joinRoom(userId, id, arenaId, body.roomIdOrCode)

    return NextResponse.json({ success: true, data })
  } catch (error) {
    const status = error instanceof QuizArenaServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal bergabung ke room.'
      },
      { status }
    )
  }
}
