import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import type { PostTrainingEmploymentStatus } from '@/generated/prisma/client'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ParticipantPostTrainingService } from '@/services/participant/participantPostTraining.service'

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
    const result = await ParticipantPostTrainingService.getForTraining(userId, id)

    if (!result.success) {
      return NextResponse.json(
        { success: false, message: result.message },
        {
          status: result.statusCode,
          headers: { 'Cache-Control': 'no-store, max-age=0' }
        }
      )
    }

    return NextResponse.json(
      { success: true, data: result.data },
      {
        status: result.statusCode,
        headers: { 'Cache-Control': 'no-store, max-age=0' }
      }
    )
  } catch (error) {
    console.error('GET /api/participant/trainings/[id]/learning/post-training error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat data pascapelatihan.' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest, context: Context) {
  try {
    const userId = await getAuthenticatedUserId(req)
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id } = await context.params
    const body = await req.json().catch(() => ({}))

    const result = await ParticipantPostTrainingService.submitResponse(userId, id, {
      sessionId: typeof body?.sessionId === 'string' ? body.sessionId : '',
      employmentStatus: body?.employmentStatus as PostTrainingEmploymentStatus | 'ENTREPRENEUR',
      companyName: typeof body?.companyName === 'string' ? body.companyName : null,
      jobTitle: typeof body?.jobTitle === 'string' ? body.jobTitle : null,
      workSector: typeof body?.workSector === 'string' ? body.workSector : null,
      workLocation: typeof body?.workLocation === 'string' ? body.workLocation : null,
      startedWorkingAt: typeof body?.startedWorkingAt === 'string' ? body.startedWorkingAt : null,
      hasObstacle: Boolean(body?.hasObstacle),
      obstacleCategory: typeof body?.obstacleCategory === 'string' ? body.obstacleCategory : null,
      obstacleDescription:
        typeof body?.obstacleDescription === 'string' ? body.obstacleDescription : null,
      supportNeeded: typeof body?.supportNeeded === 'string' ? body.supportNeeded : null,
      additionalNotes: typeof body?.additionalNotes === 'string' ? body.additionalNotes : null,
      businessProgressNote:
        typeof body?.businessProgressNote === 'string' ? body.businessProgressNote : null,
      satisfactionScore:
        typeof body?.satisfactionScore === 'number' ? body.satisfactionScore : null
    })

    if (!result.success) {
      return NextResponse.json(
        { success: false, message: result.message },
        {
          status: result.statusCode,
          headers: { 'Cache-Control': 'no-store, max-age=0' }
        }
      )
    }

    return NextResponse.json(
      { success: true, message: result.message, data: result.data },
      {
        status: result.statusCode,
        headers: { 'Cache-Control': 'no-store, max-age=0' }
      }
    )
  } catch (error) {
    console.error('POST /api/participant/trainings/[id]/learning/post-training error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal menyimpan data pascapelatihan.' },
      { status: 500 }
    )
  }
}
