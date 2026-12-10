import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import {
  getAuthenticatedSession,
  SessionAuthError
} from '@/libs/auth-session'
import {
  AnnouncementService,
  AnnouncementServiceError
} from '@/services/announcement.service'

export async function GET(request: NextRequest) {
  try {
    const session = await getAuthenticatedSession(request)
    if (!session?.userId) {
      throw new SessionAuthError('Sesi berakhir. Silakan masuk kembali.', 401)
    }

    const sp = request.nextUrl.searchParams
    const data = await AnnouncementService.listForUser(session.userId, {
      scope: sp.get('scope'),
      category: sp.get('category'),
      trainingId: sp.get('trainingId'),
      search: sp.get('search'),
      unreadOnly: sp.get('unreadOnly') === 'true'
    })

    return NextResponse.json({ success: true, data }, { status: 200 })
  } catch (err) {
    if (err instanceof SessionAuthError) {
      return NextResponse.json(
        { success: false, message: err.message },
        { status: err.status }
      )
    }
    if (err instanceof AnnouncementServiceError) {
      return NextResponse.json(
        { success: false, message: err.message },
        { status: err.statusCode }
      )
    }
    console.error('[GET /api/announcements]', err)
    return NextResponse.json(
      { success: false, message: 'Gagal memuat daftar pengumuman.' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getAuthenticatedSession(request)
    if (!session?.userId) {
      throw new SessionAuthError('Sesi berakhir. Silakan masuk kembali.', 401)
    }

    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Payload pengumuman tidak valid.' },
        { status: 400 }
      )
    }

    const created = await AnnouncementService.createAnnouncement(
      session.userId,
      body
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Pengumuman berhasil dipublikasikan.',
        data: created
      },
      { status: 201 }
    )
  } catch (err) {
    if (err instanceof SessionAuthError) {
      return NextResponse.json(
        { success: false, message: err.message },
        { status: err.status }
      )
    }
    if (err instanceof AnnouncementServiceError) {
      return NextResponse.json(
        { success: false, message: err.message },
        { status: err.statusCode }
      )
    }
    console.error('[POST /api/announcements]', err)
    return NextResponse.json(
      { success: false, message: 'Gagal membuat pengumuman.' },
      { status: 500 }
    )
  }
}
