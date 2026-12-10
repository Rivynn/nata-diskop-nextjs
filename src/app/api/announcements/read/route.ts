import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import {
  getAuthenticatedSession,
  SessionAuthError
} from '@/libs/auth-session'
import { AnnouncementService } from '@/services/announcement.service'

export async function POST(request: NextRequest) {
  try {
    const session = await getAuthenticatedSession(request)
    if (!session?.userId) {
      throw new SessionAuthError('Sesi berakhir. Silakan masuk kembali.', 401)
    }

    const body = await request.json().catch(() => null)
    if (body?.all) {
      await AnnouncementService.markAllAsRead(session.userId)
      return NextResponse.json({ success: true }, { status: 200 })
    }

    const announcementId = String(body?.announcementId || '').trim()
    if (!announcementId) {
      return NextResponse.json(
        { success: false, message: 'ID pengumuman wajib diisi.' },
        { status: 400 }
      )
    }

    await AnnouncementService.markAsRead(session.userId, announcementId)
    return NextResponse.json({ success: true }, { status: 200 })
  } catch (err) {
    if (err instanceof SessionAuthError) {
      return NextResponse.json(
        { success: false, message: err.message },
        { status: err.status }
      )
    }
    console.error('[POST /api/announcements/read]', err)
    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui status baca.' },
      { status: 500 }
    )
  }
}
