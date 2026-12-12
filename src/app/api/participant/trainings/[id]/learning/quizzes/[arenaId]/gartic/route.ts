import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { QuizArenaService, QuizArenaServiceError } from '@/services/quiz-arena.service'
import { garticCanvasUpdateSchema } from '@/validations/quiz.validation'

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
    const raw = await request.json().catch(() => null)
    const parsed = garticCanvasUpdateSchema.safeParse(raw)
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Payload kanvas Gartic tidak valid.'
        },
        { status: 400 }
      )
    }

    const data = await QuizArenaService.updateGarticCanvas(userId, id, arenaId, {
      promptId: parsed.data.promptId ?? null,
      dataUrl: parsed.data.dataUrl
    })

    return NextResponse.json({
      success: true,
      data
    })
  } catch (error) {
    const status = error instanceof QuizArenaServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memperbarui kanvas Gartic.'
      },
      { status }
    )
  }
}
