import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ChatServiceError } from '@/services/chat/chat.service'
import { LivekitCallService } from '@/services/chat/livekit-call.service'

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const activeCalls = await LivekitCallService.listIncomingActiveCalls(userId)

    return NextResponse.json(
      { success: true, data: activeCalls },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    const status = error instanceof ChatServiceError ? error.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memeriksa panggilan aktif.'
      },
      { status }
    )
  }
}
