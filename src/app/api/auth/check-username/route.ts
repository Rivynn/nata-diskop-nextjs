import { NextResponse } from 'next/server'

import { ParticipantRegisterService } from '@/services/participant-register.service'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const username = searchParams.get('username') ?? ''

    const result =
      await ParticipantRegisterService.checkUsernameAvailability(username)

    return NextResponse.json(
      {
        success: result.ok,
        available: result.available,
        message: result.message
      },
      {
        status: result.status,
        headers: {
          'Cache-Control': 'no-store, max-age=0'
        }
      }
    )
  } catch (error) {
    console.error('GET /api/auth/check-username error:', error)

    return NextResponse.json(
      {
        success: false,
        available: false,
        message: 'Gagal memeriksa ketersediaan username.'
      },
      { status: 500 }
    )
  }
}
