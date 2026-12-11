import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ParticipantAttendanceService } from '@/services/participant/participantAttendance.service'

type Context = {
  params: Promise<{ id: string }>
}

export async function POST(req: NextRequest, context: Context) {
  try {
    const userId = await getAuthenticatedUserId(req)
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id } = await context.params
    const body = await req.json().catch(() => ({}))
    const probeDescriptors = body?.descriptors ?? body?.descriptor ?? []
    const fallbackPhoto =
      typeof body?.photoBase64 === 'string'
        ? body.photoBase64
        : typeof body?.imageBase64 === 'string'
          ? body.imageBase64
          : typeof body?.selfieBase64 === 'string'
            ? body.selfieBase64
            : null

    const result = await ParticipantAttendanceService.checkInByFace(
      userId,
      id,
      probeDescriptors,
      fallbackPhoto
    )

    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        data: result.data
      },
      { status: result.statusCode, headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (err) {
    console.error('POST /api/participant/trainings/[id]/learning/attendance/face error:', err)
    return NextResponse.json(
      { success: false, message: 'Gagal memproses absensi wajah.' },
      { status: 500 }
    )
  }
}
