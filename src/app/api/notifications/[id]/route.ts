import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { NotificationService } from '@/services/notification.service'

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getAuthenticatedUserId(req)

    if (!userId) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await context.params

    if (!id?.trim()) {
      return NextResponse.json({ success: false, message: 'ID tidak valid.' }, { status: 400 })
    }

    await NotificationService.dismiss(userId, id.trim())

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/notifications/[id] error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal menghapus notifikasi.' },
      { status: 500 }
    )
  }
}
