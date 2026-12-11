import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { ZodError } from 'zod'

import { AuthError, AuthService } from '@/services/auth.service'
import { extractRequestContext } from '@/services/activity-log.service'
import { loginSchema } from '@/validations/auth.schema'
import { apiResponse } from '@/libs/response'
import { signToken } from '@/libs/jwt'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const validatedData = loginSchema.parse(body)

    const reqCtx = extractRequestContext(req.headers)

    const user = await AuthService.login(validatedData, {
      ipAddress: reqCtx.ipAddress,
      userAgent: reqCtx.userAgent,
      secChUa: req.headers.get('sec-ch-ua'),
      secChUaPlatform: req.headers.get('sec-ch-ua-platform'),
      secChUaMobile: req.headers.get('sec-ch-ua-mobile')
    })

    // Sertakan array roles & sessionId ke dalam token
    const token = await signToken({
      userId: user.id,
      roles: user.roles,
      sessionId: user.sessionId
    })

    const response = NextResponse.json(
      {
        success: true,
        status: 'success',
        message: 'Autentikasi berhasil. Selamat datang kembali.',
        data: {
          token,
          roles: user.roles,
          redirectTo: user.redirectTo
        }
      },
      { status: 200 }
    )

    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      maxAge: 60 * 60 * 24, // 1 hari
      path: '/'
    }

    // Set HTTP-Only Cookie untuk JWT & Session Token
    response.cookies.set('token', token, cookieOptions)
    response.cookies.set('session_token', user.sessionToken, cookieOptions)

    return response
  } catch (error: any) {
    if (error instanceof ZodError) {
      return apiResponse.error(
        'Data yang dimasukkan tidak valid. Silakan periksa kembali formulir Anda.',
        400,
        error.flatten().fieldErrors
      )
    }

    if (error instanceof AuthError) {
      return apiResponse.error(error.message, error.statusCode)
    }

    if (error?.message === 'INVALID_CREDENTIALS' || error?.status === 401) {
      return apiResponse.error(
        'Email atau kata sandi yang Anda masukkan salah.',
        401
      )
    }

    console.error('[LOGIN_ERROR]:', error)

    return apiResponse.error(
      'Terjadi kendala pada sistem saat memproses permintaan Anda. Silakan coba beberapa saat lagi.',
      500
    )
  }
}
