import { NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import {
  ParticipantServiceError,
  verifyParticipantService
} from '@/services/participant.service'

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const body = await request.json().catch(() => ({}))

    const updated = await verifyParticipantService(prisma, id, {
      verificationStatus: body?.verificationStatus ?? 'VERIFIED',
      verificationNotes: body?.verificationNotes,
      activateAccount: body?.activateAccount
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Status verifikasi peserta berhasil diperbarui.',
        data: updated
      },
      { status: 200 }
    )
  } catch (err) {
    const status =
      err instanceof ParticipantServiceError ? err.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Gagal memverifikasi akun peserta.'
      },
      { status }
    )
  }
}
