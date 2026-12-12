import { NextResponse } from 'next/server'

import { AssignmentCommentScope } from '@/generated/prisma/client'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  AssignmentServiceError,
  TrainingAssignmentsService
} from '@/services/training-assignments.service'

type RouteContext = {
  params: Promise<{ id: string; assignmentId: string }>
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id, assignmentId } = await context.params
    const body = (await request.json().catch(() => null)) as
      | { scope?: string; content?: string }
      | null

    if (!body?.content?.trim()) {
      return NextResponse.json(
        { success: false, message: 'Isi komentar wajib diisi.' },
        { status: 400 }
      )
    }

    const scope =
      body.scope === 'PRIVATE' ? AssignmentCommentScope.PRIVATE : AssignmentCommentScope.CLASS

    const data = await TrainingAssignmentsService.addParticipantComment(userId, id, assignmentId, {
      scope,
      content: body.content
    })

    return NextResponse.json({
      success: true,
      message: 'Komentar berhasil dikirim.',
      data
    })
  } catch (error) {
    const status = error instanceof AssignmentServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal mengirim komentar.'
      },
      { status }
    )
  }
}
