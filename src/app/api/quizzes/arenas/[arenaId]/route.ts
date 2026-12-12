import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { QuizArenaService, QuizArenaServiceError } from '@/services/quiz-arena.service'
import { quizArenaUpdateSchema } from '@/validations/quiz.validation'

type RouteContext = {
  params: Promise<{ arenaId: string }>
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { arenaId } = await context.params
    const raw = await request.json().catch(() => null)
    const parsed = quizArenaUpdateSchema.safeParse(raw)
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Validasi pembaruan kuis gagal.'
        },
        { status: 400 }
      )
    }

    const data = await QuizArenaService.updateQuizArena(userId, arenaId, parsed.data)

    return NextResponse.json({
      success: true,
      message: 'Pengaturan kuis / arena berhasil diperbarui.',
      data
    })
  } catch (error) {
    const status = error instanceof QuizArenaServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memperbarui kuis & arena.'
      },
      { status }
    )
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { arenaId } = await context.params
    const data = await QuizArenaService.deleteQuizArena(userId, arenaId)

    return NextResponse.json({
      success: true,
      message: 'Kuis / Arena berhasil dihapus.',
      data
    })
  } catch (error) {
    const status = error instanceof QuizArenaServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal menghapus kuis & arena.'
      },
      { status }
    )
  }
}
