import type { NextRequest, NextResponse } from 'next/server'

export const AUTH_TOKEN_COOKIE = 'token'
export const SESSION_TOKEN_COOKIE = 'session_token'
export const ALL_SESSION_COOKIES = [SESSION_TOKEN_COOKIE, 'diskop_session', 'sid']

export function getAuthCookieOptions(req: NextRequest) {
  const isHttps =
    req.nextUrl.protocol === 'https:' ||
    req.headers.get('x-forwarded-proto') === 'https'

  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production' && isHttps,
    path: '/',
    maxAge: 60 * 60 * 24 * 7
  }
}

export function setAuthCookies(
  response: NextResponse,
  req: NextRequest,
  params: { token: string; sessionToken?: string | null }
) {
  const options = getAuthCookieOptions(req)

  response.cookies.set(AUTH_TOKEN_COOKIE, params.token, options)

  if (params.sessionToken) {
    response.cookies.set(SESSION_TOKEN_COOKIE, params.sessionToken, options)
  }

  return response
}

export function clearAuthCookies(response: NextResponse) {
  response.cookies.delete(AUTH_TOKEN_COOKIE)

  for (const name of ALL_SESSION_COOKIES) {
    response.cookies.delete(name)
  }

  return response
}
