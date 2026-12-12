import { NextResponse } from 'next/server'
import { z } from 'zod'

import { PublicChessError, PublicChessService } from '@/services/public-chess.service'

const createRoomSchema = z.object({
  playerToken: z.string().trim().min(6).max(72),
  playerName: z.string().trim().min(1).max(48),
  isGuest: z.boolean().default(true),
  title: z.string().trim().max(100).optional(),
  preferredColor: z.enum(['w', 'b', 'random']).default('w')
})

export async function GET() {
  try {
    const data = await PublicChessService.listRooms()
    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memuat daftar meja catur.'
      },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const raw = await request.json().catch(() => null)
    const parsed = createRoomSchema.safeParse(raw)
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Data pembuatan meja catur tidak valid.'
        },
        { status: 400 }
      )
    }

    const data = await PublicChessService.createRoom(parsed.data)
    return NextResponse.json({ success: true, data }, { status: 201 })
  } catch (error) {
    const status = error instanceof PublicChessError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal membuat meja catur.'
      },
      { status }
    )
  }
}
