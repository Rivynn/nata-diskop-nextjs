import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ParticipantPostTrainingService } from '@/services/participant/participantPostTraining.service'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId(req)
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const data = await ParticipantPostTrainingService.listGlobalHistory(userId)

    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    console.error('GET /api/participant/surveys/history error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat riwayat survei pascapelatihan.' },
      { status: 500 }
    )
  }
}
