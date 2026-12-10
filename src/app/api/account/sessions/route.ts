import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { SessionService } from '@/services/session.service'

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId()

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Sesi tidak valid.' },
        { status: 401 }
      )
    }

    const sessions = await SessionService.listSessions(userId)

    return NextResponse.json(
      {
        success: true,
        data: sessions
      },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0'
        }
      }
    )
  } catch (error) {
    console.error('GET /api/account/sessions error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat daftar sesi.' },
      { status: 500 }
    )
  }
}
