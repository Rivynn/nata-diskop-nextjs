import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ChatService, ChatServiceError } from '@/services/chat/chat.service'

type RouteContext = {
  params: Promise<{ roomId: string }>
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { roomId } = await context.params
    const members = await ChatService.getRoomMembers(userId, roomId)

    return NextResponse.json(
      { success: true, data: members },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    const status = error instanceof ChatServiceError ? error.statusCode : 500
    console.error('GET /api/chat/rooms/[roomId]/members error:', error)

    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memuat anggota grup.'
      },
      { status }
    )
  }
}
