import { NextResponse } from 'next/server'
import { z } from 'zod'

import { PublicChessError, PublicChessService } from '@/services/public-chess.service'

type RouteContext = {
  params: Promise<{ roomId: string }>
}

const moveSchema = z.object({
  playerToken: z.string().trim().min(6).max(72),
  from: z.string().trim().length(2),
  to: z.string().trim().length(2),
  promotion: z.enum(['q', 'r', 'b', 'n']).optional()
})

export async function POST(request: Request, context: RouteContext) {
  try {
    const { roomId } = await context.params
    const raw = await request.json().catch(() => null)
    const parsed = moveSchema.safeParse(raw)
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Format langkah catur tidak valid.'
        },
        { status: 400 }
      )
    }

    const data = await PublicChessService.makeMove({
      roomId,
      ...parsed.data
    })
    return NextResponse.json({ success: true, data })
  } catch (error) {
    const status = error instanceof PublicChessError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Langkah catur gagal disimpan.'
      },
      { status }
    )
  }
}
