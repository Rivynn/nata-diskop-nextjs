import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ParticipantDetailService } from '@/services/participant/participant-detail.service'

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const viewerUserId = await getAuthenticatedUserId()
    if (!viewerUserId) {
      return NextResponse.json(
        { success: false, message: 'Sesi pengguna tidak valid.' },
        { status: 401 }
      )
    }

    const { id } = await context.params
    const result = await ParticipantDetailService.getParticipantDetail(viewerUserId, id)

    if (!result.success) {
      return NextResponse.json(
        { success: false, message: result.message },
        { status: result.statusCode }
      )
    }

    return NextResponse.json(
      { success: true, data: result.data },
      { status: 200, headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (err) {
    console.error('GET /api/participants/[id]/detail error:', err)
    return NextResponse.json(
      { success: false, message: 'Gagal memuat detail profil peserta.' },
      { status: 500 }
    )
  }
}
