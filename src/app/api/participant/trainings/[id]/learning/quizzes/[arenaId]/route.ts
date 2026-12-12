import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { QuizArenaService, QuizArenaServiceError } from '@/services/quiz-arena.service'
import { submitQuizAttemptSchema } from '@/validations/quiz.validation'

type RouteContext = {
  params: Promise<{ id: string; arenaId: string }>
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id, arenaId } = await context.params
    const data = await QuizArenaService.getParticipantQuizDetail(userId, id, arenaId)

    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    const status = error instanceof QuizArenaServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memuat kuis & arena.'
      },
      { status }
    )
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id, arenaId } = await context.params
    const raw = await request.json().catch(() => null)
    const parsed = submitQuizAttemptSchema.safeParse(raw)
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Format pengiriman jawaban tidak valid.'
        },
        { status: 400 }
      )
    }

    const data = await QuizArenaService.submitQuizAttempt(userId, id, arenaId, parsed.data)

    return NextResponse.json({
      success: true,
      message: 'Jawaban berhasil dikirim dan dihitung!',
      data
    })
  } catch (error) {
    const status = error instanceof QuizArenaServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal mengirim jawaban kuis.'
      },
      { status }
    )
  }
}
