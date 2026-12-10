import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { NotificationService } from '@/services/notification.service'

export async function GET(req: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId(req)

    if (!userId) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 })
    }

    const limit = Number(req.nextUrl.searchParams.get('limit') || '20')
    const autoMarkRead = req.nextUrl.searchParams.get('autoRead') === 'true'
    const pathname = req.nextUrl.searchParams.get('pathname')

    const data = await NotificationService.getUserNotifications(userId, {
      limit,
      autoMarkRead,
      pathname
    })

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('GET /api/notifications error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat notifikasi.' },
      { status: 500 }
    )
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId(req)

    if (!userId) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json().catch(() => null)
    const read = typeof body?.read === 'boolean' ? body.read : true

    if (body?.markAll === true) {
      await NotificationService.markAllReadStatus(userId, read)

      return NextResponse.json({ success: true })
    }

    if (typeof body?.id === 'string' && body.id.trim()) {
      await NotificationService.setReadStatus(userId, body.id.trim(), read)
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ success: false, message: 'Payload tidak valid.' }, { status: 400 })
  } catch (error) {
    console.error('PATCH /api/notifications error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui status notifikasi.' },
      { status: 500 }
    )
  }
}
