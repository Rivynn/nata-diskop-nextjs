import { NextResponse } from 'next/server'

import type { QuizLanguage, QuizQuestionScope, QuizQuestionType } from '@/generated/prisma/client'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import { QuizArenaService, QuizArenaServiceError } from '@/services/quiz-arena.service'
import { quizTemplateInputSchema } from '@/validations/quiz.validation'

export async function GET(request: Request) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const url = new URL(request.url)
    const scope = (url.searchParams.get('scope') as QuizQuestionScope | 'ALL' | null) ?? 'ALL'
    const trainingId = url.searchParams.get('trainingId') || undefined
    const type = (url.searchParams.get('type') as QuizQuestionType | 'ALL' | null) ?? 'ALL'
    const language = (url.searchParams.get('language') as QuizLanguage | 'ALL' | null) ?? 'ALL'
    const search = url.searchParams.get('search') || undefined

    const data = await QuizArenaService.listQuestionTemplates(userId, {
      scope,
      trainingId,
      type,
      language,
      search
    })

    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    const status = error instanceof QuizArenaServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memuat template soal.'
      },
      { status }
    )
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const raw = await request.json().catch(() => null)
    const parsed = quizTemplateInputSchema.safeParse(raw)
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Validasi template soal gagal.'
        },
        { status: 400 }
      )
    }

    const data = await QuizArenaService.createQuestionTemplate(userId, parsed.data)

    return NextResponse.json(
      {
        success: true,
        message: 'Template soal berhasil dibuat.',
        data
      },
      { status: 201 }
    )
  } catch (error) {
    const status = error instanceof QuizArenaServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal membuat template soal.'
      },
      { status }
    )
  }
}
