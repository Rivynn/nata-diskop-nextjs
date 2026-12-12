import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { QuizArenaService, QuizArenaServiceError } from '@/services/quiz-arena.service'
import { cloneTemplateSchema } from '@/validations/quiz.validation'

export async function POST(request: Request) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const raw = await request.json().catch(() => null)
    const parsed = cloneTemplateSchema.safeParse(raw)
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Validasi clone template gagal.'
        },
        { status: 400 }
      )
    }

    const data = await QuizArenaService.cloneTemplateToTraining(userId, parsed.data)

    return NextResponse.json(
      {
        success: true,
        message: 'Template berhasil disalin ke soal pelatihan (tanpa mengubah template asli).',
        data
      },
      { status: 201 }
    )
  } catch (error) {
    const status = error instanceof QuizArenaServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal menyalin template soal.'
      },
      { status }
    )
  }
}
