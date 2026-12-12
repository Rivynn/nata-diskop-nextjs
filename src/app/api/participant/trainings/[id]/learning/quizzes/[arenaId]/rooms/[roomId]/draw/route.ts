import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { QuizArenaServiceError } from '@/services/quiz-arena.service'
import { QuizRoomService } from '@/services/quiz-room.service'
import { updateRoomCanvasSchema } from '@/validations/quiz.validation'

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
    const raw = await request.json().catch(() => null)
    const parsed = updateRoomCanvasSchema.safeParse(raw)
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Payload kanvas tidak valid.'
        },
        { status: 400 }
      )
    }

    const data = await QuizRoomService.updateRoomCanvas(userId, id, arenaId, roomId, parsed.data.dataUrl)

    return NextResponse.json({ success: true, data })
  } catch (error) {
    const status = error instanceof QuizArenaServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memperbarui kanvas.'
      },
      { status }
    )
  }
}
