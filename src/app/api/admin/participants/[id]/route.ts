import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { prisma } from '@/libs/prisma'
import {
  deleteParticipantService,
  ParticipantServiceError,
  updateParticipantService,
  type ParticipantUpsertInput
} from '@/services/participant.service'

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const actorUserId = await getAuthenticatedUserId(request)
    const body = (await request.json().catch(() => null)) as ParticipantUpsertInput | null

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Payload permintaan tidak valid.' },
        { status: 400 }
      )
    }

    const updated = await updateParticipantService(prisma, id, body, actorUserId)

    return NextResponse.json(
      {
        success: true,
        message: 'Data peserta berhasil diperbarui.',
        data: updated
      },
      { status: 200 }
    )
  } catch (err) {
    const status = err instanceof ParticipantServiceError ? err.statusCode : 500

    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error ? err.message : 'Gagal memperbarui data peserta.'
      },
      { status }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const actorUserId = await getAuthenticatedUserId(request)
    const deleted = await deleteParticipantService(prisma, id, actorUserId)

    return NextResponse.json(
      {
        success: true,
        message: 'Data peserta berhasil dihapus.',
        data: deleted
      },
      { status: 200 }
    )
  } catch (err) {
    const status = err instanceof ParticipantServiceError ? err.statusCode : 500

    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error ? err.message : 'Gagal menghapus data peserta.'
      },
      { status }
    )
  }
}
