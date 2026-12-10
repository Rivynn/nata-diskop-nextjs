import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  getInstructorEvaluationsService,
  InstructorEvaluationServiceError,
  updateEvaluationVisibilityService
} from '@/services/instructorEvaluation.service'

type Context = {
  params: Promise<{ id: string }>
}

const handleError = (err: unknown, fallbackMessage: string) => {
  if (err instanceof InstructorEvaluationServiceError) {
    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.statusCode }
    )
  }

  console.error(fallbackMessage, err)
  return NextResponse.json(
    { success: false, message: fallbackMessage },
    { status: 500 }
  )
}

export async function GET(request: NextRequest, context: Context) {
  try {
    const { id } = await context.params
    const sourceParam = request.nextUrl.searchParams.get('source')

    const data = await getInstructorEvaluationsService(prisma, id, sourceParam)

    return NextResponse.json({
      success: true,
      ...data
    })
  } catch (err) {
    return handleError(err, 'Gagal memuat data evaluasi pelatih.')
  }
}

export async function PATCH(request: NextRequest, context: Context) {
  try {
    const { id } = await context.params
    const actorId = await getAuthenticatedUserId(request)

    if (!actorId) {
      return NextResponse.json(
        { success: false, message: 'Pengguna tidak terautentikasi.' },
        { status: 401 }
      )
    }

    const body = await request.json().catch(() => null)
    const evaluationId = body?.evaluationId
    const visibility = body?.visibility === 'hidden' ? 'hidden' : 'visible'

    if (evaluationId === undefined || evaluationId === null || evaluationId === '') {
      return NextResponse.json(
        { success: false, message: 'ID evaluasi wajib disertakan.' },
        { status: 400 }
      )
    }

    const updated = await updateEvaluationVisibilityService(
      prisma,
      id,
      evaluationId,
      visibility
    )

    return NextResponse.json({
      success: true,
      message: 'Status tampilan evaluasi berhasil diperbarui.',
      data: updated
    })
  } catch (err) {
    return handleError(err, 'Gagal memperbarui status tampilan evaluasi.')
  }
}
