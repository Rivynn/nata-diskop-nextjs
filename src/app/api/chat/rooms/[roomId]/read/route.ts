import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ChatService, ChatServiceError } from '@/services/chat/chat.service'

type RouteContext = {
  params: Promise<{ roomId: string }>
}

export async function POST(_request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { roomId } = await context.params
    const data = await ChatService.markRoomAsRead(userId, roomId)

    return NextResponse.json({ success: true, data })
  } catch (error) {
    const status = error instanceof ChatServiceError ? error.statusCode : 500
    console.error('POST /api/chat/rooms/[roomId]/read error:', error)

    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal menandai pesan dibaca.'
      },
      { status }
    )
  }
}
