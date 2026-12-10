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

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthenticatedSession(request)
    if (!session?.userId) {
      throw new SessionAuthError('Sesi berakhir. Silakan masuk kembali.', 401)
    }

    const { id } = await context.params
    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Payload pengumuman tidak valid.' },
        { status: 400 }
      )
    }

    const updated = await AnnouncementService.updateAnnouncement(
      session.userId,
      id,
      body
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Pengumuman berhasil diperbarui.',
        data: updated
      },
      { status: 200 }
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
    console.error('[PATCH /api/announcements/[id]]', err)
    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui pengumuman.' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthenticatedSession(request)
    if (!session?.userId) {
      throw new SessionAuthError('Sesi berakhir. Silakan masuk kembali.', 401)
    }

    const { id } = await context.params
    await AnnouncementService.deleteAnnouncement(session.userId, id)

    return NextResponse.json(
      {
        success: true,
        message: 'Pengumuman berhasil dihapus.'
      },
      { status: 200 }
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
    console.error('[DELETE /api/announcements/[id]]', err)
    return NextResponse.json(
      { success: false, message: 'Gagal menghapus pengumuman.' },
      { status: 500 }
    )
  }
}
