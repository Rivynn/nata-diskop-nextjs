import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { QuizArenaService, QuizArenaServiceError } from '@/services/quiz-arena.service'
import { reviewQuizAnswerSchema } from '@/validations/quiz.validation'

type RouteContext = {
  params: Promise<{ attemptId: string; answerId: string }>
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { attemptId, answerId } = await context.params
    const raw = await request.json().catch(() => null)
    const parsed = reviewQuizAnswerSchema.safeParse(raw)
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Validasi review jawaban gagal.'
        },
        { status: 400 }
      )
    }

    const data = await QuizArenaService.reviewQuizAnswer(userId, attemptId, answerId, parsed.data)

    return NextResponse.json({
      success: true,
      message: 'Review skor manual berhasil disimpan & disinkronkan.',
      data
    })
  } catch (error) {
    const status = error instanceof QuizArenaServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal menyimpan review nilai kuis.'
      },
      { status }
    )
  }
}
