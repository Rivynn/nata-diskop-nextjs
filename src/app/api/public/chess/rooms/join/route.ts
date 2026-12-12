import { NextResponse } from 'next/server'
import { z } from 'zod'

import { PublicChessError, PublicChessService } from '@/services/public-chess.service'

const joinSchema = z.object({
  roomIdOrCode: z.string().trim().min(3).max(60),
  playerToken: z.string().trim().min(6).max(72),
  playerName: z.string().trim().min(1).max(48),
  isGuest: z.boolean().default(true)
})

export async function POST(request: Request) {
  try {
    const raw = await request.json().catch(() => null)
    const parsed = joinSchema.safeParse(raw)
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Data bergabung ke meja catur tidak valid.'
        },
        { status: 400 }
      )
    }

    const data = await PublicChessService.joinRoom(parsed.data)
    return NextResponse.json({ success: true, data })
  } catch (error) {
    const status = error instanceof PublicChessError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal bergabung ke meja catur.'
      },
      { status }
    )
  }
}
