import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ChatService } from '@/services/chat/chat.service'

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, unreadCount: 0 }, { status: 401 })
    }

    const unreadCount = await ChatService.getUnreadCount(userId)

    return NextResponse.json(
      { success: true, unreadCount },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    console.error('GET /api/chat/unread error:', error)
    return NextResponse.json({ success: false, unreadCount: 0 }, { status: 500 })
  }
}
