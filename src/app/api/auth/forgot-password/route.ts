import { NextResponse } from 'next/server'

import { ForgotPasswordService } from '@/services/forgot-password.service'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null)
    const email = typeof body?.email === 'string' ? body.email.trim() : ''

    if (!email) {
      return NextResponse.json(
        { success: false, message: 'Email wajib diisi.' },
        { status: 400 }
      )
    }

    if (!EMAIL_PATTERN.test(email)) {
      return NextResponse.json(
        { success: false, message: 'Masukkan alamat email yang valid.' },
        { status: 400 }
      )
    }

    const result = await ForgotPasswordService.requestReset(email)

    return NextResponse.json({
      success: true,
      message: result.message
    })
  } catch (error) {
    console.error('POST /api/auth/forgot-password error:', error)

    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan pada server. Silakan coba lagi.' },
      { status: 500 }
    )
  }
}
