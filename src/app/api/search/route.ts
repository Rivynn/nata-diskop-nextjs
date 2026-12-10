import { NextRequest, NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { NavbarSearchService } from '@/services/navbar-search.service'

export async function GET(req: NextRequest) {
  try {
    const viewerUserId = await getAuthenticatedUserId()
    if (!viewerUserId) {
      return NextResponse.json(
        { success: false, message: 'Sesi pengguna tidak valid.' },
        { status: 401 }
      )
    }

    const { searchParams } = req.nextUrl
    const query = searchParams.get('q') ?? ''
    const panelHint = searchParams.get('panel')
    const limit = Number(searchParams.get('limit') ?? 5)
    const trainingOffset = Number(searchParams.get('trainingOffset') ?? 0)
    const participantOffset = Number(searchParams.get('participantOffset') ?? 0)
    const userOffset = Number(searchParams.get('userOffset') ?? 0)
    const kind = (searchParams.get('kind') ?? 'all').toLowerCase()

    const payload = await NavbarSearchService.search({
      viewerUserId,
      query,
      panelHint,
      limit,
      trainingOffset,
      participantOffset,
      userOffset,
      includeTrainings: kind === 'all' || kind === 'trainings',
      includeParticipants: kind === 'all' || kind === 'participants',
      includeUsers: kind === 'all' || kind === 'users'
    })

    return NextResponse.json(
      { success: true, data: payload },
      { status: 200, headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (err) {
    console.error('GET /api/search error:', err)
    return NextResponse.json(
      { success: false, message: 'Gagal melakukan pencarian.' },
      { status: 500 }
    )
  }
}
