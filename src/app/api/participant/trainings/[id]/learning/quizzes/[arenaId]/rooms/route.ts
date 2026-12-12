import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { QuizArenaServiceError } from '@/services/quiz-arena.service'
import { QuizRoomService } from '@/services/quiz-room.service'
import { createArenaRoomSchema } from '@/validations/quiz.validation'

type RouteContext = {
  params: Promise<{ id: string; arenaId: string }>
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id, arenaId } = await context.params
    const data = await QuizRoomService.listRooms(userId, id, arenaId)

    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    const status = error instanceof QuizArenaServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memuat daftar room.'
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

    const { id, arenaId } = await context.params
    const raw = await request.json().catch(() => null)
    const parsed = createArenaRoomSchema.safeParse(raw)
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Validasi pembuatan room gagal.'
        },
        { status: 400 }
      )
    }

    const data = await QuizRoomService.createRoom(userId, id, arenaId, parsed.data)

    return NextResponse.json(
      { success: true, message: 'Room mabar berhasil dibuat!', data },
      { status: 201 }
    )
  } catch (error) {
    const status = error instanceof QuizArenaServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal membuat room.'
      },
      { status }
    )
  }
}
