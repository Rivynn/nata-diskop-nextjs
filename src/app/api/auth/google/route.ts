import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { createSignedOAuthState, getGoogleLoginUrl } from '@/libs/google-oauth'

export async function GET(req: NextRequest) {
  try {
    const state = createSignedOAuthState()
    const authUrl = getGoogleLoginUrl(state)

    return NextResponse.redirect(authUrl)
  } catch (error) {
    console.error('Google OAuth init error:', error)

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin || 'http://localhost:3000'
    const loginUrl = new URL('/auth/login', baseUrl)

    loginUrl.searchParams.set('error', 'Konfigurasi Google Login belum siap.')

    return NextResponse.redirect(loginUrl)
  }
}
