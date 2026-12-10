import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ParticipantRegistrationService } from '@/services/participant/participantRegistration.service'

export async function PATCH(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getAuthenticatedUserId()

    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id } = await context.params
    const result = await ParticipantRegistrationService.cancelByUserId(userId, id)

    if (!result.success) {
      return NextResponse.json(
        { success: false, message: result.message },
        { status: result.statusCode }
      )
    }

    return NextResponse.json(
      {
        success: true,
        currentUserId: userId,
        message: result.message ?? 'Pendaftaran berhasil dibatalkan.',
        data: result.data
      },
      {
        headers: { 'Cache-Control': 'no-store, max-age=0' }
      }
    )
  } catch (error) {
    console.error('PATCH /api/participant/registrations/[id]/cancel error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal membatalkan pendaftaran.' },
      { status: 500 }
    )
  }
}
