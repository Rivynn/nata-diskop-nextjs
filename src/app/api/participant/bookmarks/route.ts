import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ParticipantBookmarkService } from '@/services/participant/participantBookmark.service'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId(req)
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const data = await ParticipantBookmarkService.listByUserId(userId)

    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    console.error('GET /api/participant/bookmarks error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat pelatihan yang ditandai.' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId(req)
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const body = (await req.json().catch(() => ({}))) as { trainingId?: unknown }
    const trainingId = typeof body?.trainingId === 'string' ? body.trainingId : ''

    const result = await ParticipantBookmarkService.addBookmark(userId, trainingId)

    if (!result.success) {
      return NextResponse.json(
        { success: false, message: result.message },
        { status: result.statusCode }
      )
    }

    return NextResponse.json(
      {
        success: true,
        message: result.message,
        data: result.data
      },
      { status: result.statusCode }
    )
  } catch (error) {
    console.error('POST /api/participant/bookmarks error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal menandai pelatihan.' },
      { status: 500 }
    )
  }
}
