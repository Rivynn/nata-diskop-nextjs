import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ChatService, ChatServiceError } from '@/services/chat/chat.service'

type RouteContext = {
  params: Promise<{ roomId: string }>
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { roomId } = await context.params
    const { searchParams } = new URL(request.url)
    const beforeId = searchParams.get('beforeId')
    const rawLimit = Number(searchParams.get('limit') ?? 60)
    const limit = Number.isFinite(rawLimit) ? rawLimit : 60

    const result = await ChatService.getRoomMessages(userId, roomId, {
      limit,
      beforeId
    })

    return NextResponse.json(
      { success: true, data: result.messages, hasMore: result.hasMore },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    const status = error instanceof ChatServiceError ? error.statusCode : 500
    console.error('GET /api/chat/rooms/[roomId]/messages error:', error)

    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memuat pesan.'
      },
      { status }
    )
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { roomId } = await context.params
    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Payload pesan tidak valid.' },
        { status: 400 }
      )
    }

    const message = await ChatService.sendMessage(userId, roomId, {
      body: (body as { body?: string }).body,
      type: (body as { type?: 'TEXT' | 'IMAGE' | 'FILE' }).type,
      attachmentUrl: (body as { attachmentUrl?: string }).attachmentUrl,
      attachmentName: (body as { attachmentName?: string }).attachmentName,
      attachmentMime: (body as { attachmentMime?: string }).attachmentMime,
      attachmentSize: (body as { attachmentSize?: number }).attachmentSize,
      replyToId: (body as { replyToId?: string }).replyToId
    })

    return NextResponse.json({ success: true, data: message }, { status: 201 })
  } catch (error) {
    const status = error instanceof ChatServiceError ? error.statusCode : 500
    console.error('POST /api/chat/rooms/[roomId]/messages error:', error)

    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal mengirim pesan.'
      },
      { status }
    )
  }
}
