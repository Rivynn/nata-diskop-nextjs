import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { apiResponse } from '@/libs/response'
import { PasswordError, PasswordService } from '@/services/password.service'
import { changePasswordSchema } from '@/validations/password.schema'

async function handlePasswordUpdate(req: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId(req)

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Sesi tidak valid atau telah berakhir.' },
        { status: 401 }
      )
    }

    const body = await req.json().catch(() => null)

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Format data permintaan tidak valid.' },
        { status: 400 }
      )
    }

    const parsed = changePasswordSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Data kata sandi tidak valid.',
          errors: parsed.error.flatten().fieldErrors
        },
        { status: 400 }
      )
    }

    const meta = {
      ipAddress: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null,
      userAgent: req.headers.get('user-agent')?.slice(0, 255) || null,
      location: req.headers.get('x-vercel-ip-city') || null
    }

    const result = await PasswordService.changePassword(userId, parsed.data, meta)

    return apiResponse.success(result, 'Kata sandi berhasil diperbarui.')
  } catch (error) {
    if (error instanceof PasswordError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('PATCH /api/account/password error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui kata sandi.' },
      { status: 500 }
    )
  }
}

export async function PATCH(req: NextRequest) {
  return handlePasswordUpdate(req)
}

export async function POST(req: NextRequest) {
  return handlePasswordUpdate(req)
}
