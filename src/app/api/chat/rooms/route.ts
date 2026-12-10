import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ChatService, ChatServiceError } from '@/services/chat/chat.service'

export async function GET(request: Request) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const sync = searchParams.get('sync') === '1'
    const data = await ChatService.getWorkspaceData(userId, { sync })

    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    const status = error instanceof ChatServiceError ? error.statusCode : 500
    console.error('GET /api/chat/rooms error:', error)

    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memuat ruang percakapan.'
      },
      { status }
    )
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Payload permintaan tidak valid.' },
        { status: 400 }
      )
    }

    const { type, targetUserId, trainingId } = body as {
      type?: string
      targetUserId?: string
      trainingId?: string
    }

    if (type === 'TRAINING_GROUP' || trainingId) {
      const result = await ChatService.openOrCreateTrainingGroupRoom(
        userId,
        String(trainingId ?? '')
      )
      return NextResponse.json({ success: true, data: result }, { status: 200 })
    }

    if (targetUserId) {
      const result = await ChatService.openOrCreateDirectRoom(userId, String(targetUserId))
      return NextResponse.json({ success: true, data: result }, { status: 200 })
    }

    return NextResponse.json(
      { success: false, message: 'targetUserId atau trainingId wajib diisi.' },
      { status: 400 }
    )
  } catch (error) {
    const status = error instanceof ChatServiceError ? error.statusCode : 500
    console.error('POST /api/chat/rooms error:', error)

    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal membuka percakapan.'
      },
      { status }
    )
  }
}
