import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { QuizArenaService, QuizArenaServiceError } from '@/services/quiz-arena.service'
import { quizTemplateInputSchema } from '@/validations/quiz.validation'

type RouteContext = {
  params: Promise<{ templateId: string }>
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { templateId } = await context.params
    const raw = await request.json().catch(() => null)
    const parsed = quizTemplateInputSchema.safeParse(raw)
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Validasi pembaruan soal gagal.'
        },
        { status: 400 }
      )
    }

    const data = await QuizArenaService.updateQuestionTemplate(userId, templateId, parsed.data)

    return NextResponse.json({
      success: true,
      message: 'Template soal berhasil diperbarui.',
      data
    })
  } catch (error) {
    const status = error instanceof QuizArenaServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memperbarui template soal.'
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

    const { templateId } = await context.params
    const data = await QuizArenaService.deleteQuestionTemplate(userId, templateId)

    return NextResponse.json({
      success: true,
      message: 'Template soal berhasil dihapus.',
      data
    })
  } catch (error) {
    const status = error instanceof QuizArenaServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal menghapus template soal.'
      },
      { status }
    )
  }
}
