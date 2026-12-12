import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ChatServiceError } from '@/services/chat/chat.service'
import { LivekitCallService, type CallMediaMode } from '@/services/chat/livekit-call.service'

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
    const status = await LivekitCallService.getRoomCallStatus(userId, roomId)

    return NextResponse.json(
      { success: true, data: status },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    const status = error instanceof ChatServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memeriksa status panggilan.'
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
    const body = (await request.json().catch(() => null)) as { mode?: string } | null
    const mode: CallMediaMode = body?.mode === 'AUDIO' ? 'AUDIO' : 'VIDEO'

    const payload = await LivekitCallService.startOrJoinCall(userId, roomId, mode)

    return NextResponse.json({ success: true, data: payload }, { status: 200 })
  } catch (error) {
    const status = error instanceof ChatServiceError ? error.statusCode : 500
    console.error('POST /api/chat/rooms/[roomId]/call error:', error)
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memulai panggilan.'
      },
      { status }
    )
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { roomId } = await context.params
    const result = await LivekitCallService.endOrLeaveCall(userId, roomId)

    return NextResponse.json({ success: true, data: result }, { status: 200 })
  } catch (error) {
    const status = error instanceof ChatServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal mengakhiri panggilan.'
      },
      { status }
    )
  }
}
