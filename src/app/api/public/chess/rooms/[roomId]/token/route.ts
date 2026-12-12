import { NextResponse } from 'next/server'

import { PublicChessError, PublicChessService } from '@/services/public-chess.service'

type RouteContext = {
  params: Promise<{ roomId: string }>
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const { roomId } = await context.params
    const { searchParams } = new URL(request.url)
    const playerToken = searchParams.get('playerToken') || `guest-${Date.now()}`
    const playerName = searchParams.get('playerName') || 'Pemain Tamu'

    const data = await PublicChessService.issueLivekitToken({
      roomName: `diskop-chess-room-${roomId}`,
      playerToken,
      playerName
    })

    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    const status = error instanceof PublicChessError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal membuat token LiveKit meja.'
      },
      { status }
    )
  }
}
