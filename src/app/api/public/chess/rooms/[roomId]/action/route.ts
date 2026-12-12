import { NextResponse } from 'next/server'
import { z } from 'zod'

import { PublicChessError, PublicChessService } from '@/services/public-chess.service'

type RouteContext = {
  params: Promise<{ roomId: string }>
}

const actionSchema = z.object({
  playerToken: z.string().trim().min(6).max(72),
  playerName: z.string().trim().min(1).max(48),
  isGuest: z.boolean().default(true),
  action: z.enum(['resign', 'offer_draw', 'accept_draw', 'rematch', 'chat']),
  message: z.string().trim().max(260).optional()
})

export async function POST(request: Request, context: RouteContext) {
  try {
    const { roomId } = await context.params
    const raw = await request.json().catch(() => null)
    const parsed = actionSchema.safeParse(raw)
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Aksi catur tidak valid.'
        },
        { status: 400 }
      )
    }

    const data = await PublicChessService.performAction({
      roomId,
      ...parsed.data
    })
    return NextResponse.json({ success: true, data })
  } catch (error) {
    const status = error instanceof PublicChessError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal menjalankan aksi pertandingan.'
      },
      { status }
    )
  }
}
