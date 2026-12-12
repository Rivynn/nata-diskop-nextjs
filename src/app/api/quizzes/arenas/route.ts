import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { QuizArenaService, QuizArenaServiceError } from '@/services/quiz-arena.service'
import { quizArenaCreateSchema } from '@/validations/quiz.validation'

export async function POST(request: Request) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const raw = await request.json().catch(() => null)
    const parsed = quizArenaCreateSchema.safeParse(raw)
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Validasi kuis & arena gagal.'
        },
        { status: 400 }
      )
    }

    const data = await QuizArenaService.createQuizArena(userId, parsed.data)

    return NextResponse.json(
      {
        success: true,
        message: 'Kuis / Arena Interaktif berhasil dibuat.',
        data
      },
      { status: 201 }
    )
  } catch (error) {
    const status = error instanceof QuizArenaServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal membuat kuis & arena.'
      },
      { status }
    )
  }
}
