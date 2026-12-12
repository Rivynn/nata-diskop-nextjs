import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  AssignmentServiceError,
  TrainingAssignmentsService
} from '@/services/training-assignments.service'

type RouteContext = {
  params: Promise<{ id: string; assignmentId: string }>
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id, assignmentId } = await context.params
    const data = await TrainingAssignmentsService.getParticipantAssignmentDetail(
      userId,
      id,
      assignmentId
    )

    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    const status = error instanceof AssignmentServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memuat detail tugas.'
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

    const { id, assignmentId } = await context.params
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
    if (!body) {
      return NextResponse.json(
        { success: false, message: 'Payload pengumpulan tugas tidak valid.' },
        { status: 400 }
      )
    }

    await TrainingAssignmentsService.submitParticipantTask(
      userId,
      id,
      assignmentId,
      body as Parameters<typeof TrainingAssignmentsService.submitParticipantTask>[3]
    )

    const detail = await TrainingAssignmentsService.getParticipantAssignmentDetail(
      userId,
      id,
      assignmentId
    )

    return NextResponse.json({
      success: true,
      message: 'Jawaban tugas berhasil dikumpulkan.',
      data: detail
    })
  } catch (error) {
    const status = error instanceof AssignmentServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal mengumpulkan tugas.'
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

    const { id, assignmentId } = await context.params
    const data = await TrainingAssignmentsService.unsubmitParticipantTask(userId, id, assignmentId)

    return NextResponse.json({
      success: true,
      message: 'Pengiriman tugas dibatalkan. Silakan perbarui berkas dan kirim kembali.',
      data
    })
  } catch (error) {
    const status = error instanceof AssignmentServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal membatalkan pengiriman tugas.'
      },
      { status }
    )
  }
}
