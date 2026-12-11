import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ParticipantStatsService } from '@/services/participant/participantStats.service'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId(req)
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const data = await ParticipantStatsService.getByUserId(userId)

    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    console.error('GET /api/participant/stats error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat statistik akun peserta.' },
      { status: 500 }
    )
  }
}
