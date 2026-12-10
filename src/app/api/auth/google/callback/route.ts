import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { setAuthCookies } from '@/libs/auth-cookies'
import { fetchGoogleUserFromCode, verifySignedOAuthState } from '@/libs/google-oauth'
import { signToken } from '@/libs/jwt'
import { AuthError, AuthService } from '@/services/auth.service'

function redirectLoginError(req: NextRequest, message: string) {
  const loginUrl = new URL('/auth/login', req.url)

  loginUrl.searchParams.set('error', message)

  return NextResponse.redirect(loginUrl)
}

function getSafeRedirectPath(target: unknown): string {
  if (typeof target !== 'string') return '/dashboard'
  const trimmed = target.trim()

  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return '/dashboard'
  }

  return trimmed
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const oauthError = searchParams.get('error')

  if (oauthError) {
    return redirectLoginError(req, 'Login Google dibatalkan.')
  }

  if (!code || !verifySignedOAuthState(state)) {
    return redirectLoginError(req, 'Sesi autentikasi Google tidak valid.')
  }

  try {
    const googleProfile = await fetchGoogleUserFromCode(code)
    const meta = {
      ipAddress: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null,
      userAgent: req.headers.get('user-agent')?.slice(0, 255) || null,
      secChUa: req.headers.get('sec-ch-ua'),
      secChUaPlatform: req.headers.get('sec-ch-ua-platform'),
      secChUaMobile: req.headers.get('sec-ch-ua-mobile')
    }

    const result = await AuthService.loginWithGoogle(googleProfile, meta)
    const roles = Array.isArray(result.roles) ? result.roles : []

    const jwtToken = await signToken({
      userId: String(result.id),
      roles
    })

    const safePath = getSafeRedirectPath(result.redirectTo)
    const response = NextResponse.redirect(new URL(safePath, req.url))

    return setAuthCookies(response, req, {
      token: jwtToken,
      sessionToken: result.sessionToken
    })
  } catch (error) {
    console.error('Google OAuth callback error:', error)
    const message = error instanceof AuthError ? error.message : 'Gagal masuk dengan akun Google.'

    return redirectLoginError(req, message)
  }
}
