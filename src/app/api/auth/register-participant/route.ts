import { NextResponse } from 'next/server'

import {
  ParticipantRegisterService,
  type ParticipantRegisterInput
} from '@/services/participant-register.service'

export async function POST(request: Request) {
  try {
    const body = (await request
      .json()
      .catch(() => null)) as ParticipantRegisterInput | null

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        {
          success: false,
          message: 'Payload permintaan tidak valid.'
        },
        { status: 400 }
      )
    }

    const result = await ParticipantRegisterService.registerParticipant(body)

    return NextResponse.json(
      {
        success: result.ok,
        message: result.message,
        ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
        ...(result.redirectTo ? { redirectTo: result.redirectTo } : {}),
        ...(result.data ? { data: result.data } : {})
      },
      {
        status: result.status,
        headers: {
          'Cache-Control': 'no-store, max-age=0'
        }
      }
    )
  } catch (error) {
    console.error('POST /api/auth/register-participant error:', error)

    return NextResponse.json(
      {
        success: false,
        message: 'Terjadi kesalahan pada server saat memproses pendaftaran.'
      },
      { status: 500 }
    )
  }
}
