import { NextRequest, NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ParticipantEvaluationsService } from '@/services/participant/participantEvaluations.service'

type Context = {
  params: Promise<{ id: string }>
}

export async function GET(_req: NextRequest, context: Context) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id } = await context.params
    const result = await ParticipantEvaluationsService.getEvaluationsForUser(userId, id)

    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        data: result.data
      },
      {
        status: result.statusCode,
        headers: { 'Cache-Control': 'no-store, max-age=0' }
      }
    )
  } catch (error) {
    console.error('GET /api/participant/trainings/[id]/learning/evaluations error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat data evaluasi instruktur.' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest, context: Context) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id } = await context.params
    const body = await req.json().catch(() => ({}))

    const result = await ParticipantEvaluationsService.submitEvaluation(userId, id, {
      trainerProfileId: typeof body?.trainerProfileId === 'string' ? body.trainerProfileId : '',
      rating: Number(body?.rating),
      title: typeof body?.title === 'string' ? body.title : null,
      comment: typeof body?.comment === 'string' ? body.comment : null
    })

    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        data: result.data
      },
      {
        status: result.statusCode,
        headers: { 'Cache-Control': 'no-store, max-age=0' }
      }
    )
  } catch (error) {
    console.error('POST /api/participant/trainings/[id]/learning/evaluations error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal menyimpan evaluasi instruktur.' },
      { status: 500 }
    )
  }
}
