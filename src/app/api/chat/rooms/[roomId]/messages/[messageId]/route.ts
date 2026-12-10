import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ChatService, ChatServiceError } from '@/services/chat/chat.service'

type RouteContext = {
  params: Promise<{ roomId: string; messageId: string }>
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { roomId, messageId } = await context.params
    const data = await ChatService.deleteMessage(userId, roomId, messageId)

    return NextResponse.json({ success: true, data })
  } catch (error) {
    const status = error instanceof ChatServiceError ? error.statusCode : 500
    console.error('DELETE /api/chat/rooms/[roomId]/messages/[messageId] error:', error)

    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal menghapus pesan.'
      },
      { status }
    )
  }
}
