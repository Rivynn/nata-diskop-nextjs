import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { ALL_SESSION_COOKIES, AUTH_TOKEN_COOKIE, clearAuthCookies } from '@/libs/auth-cookies'
import { verifyToken } from '@/libs/jwt'
import { getDashboardUrlByRole, isRoleAllowedInPath } from '@/libs/role-redirect'

const publicRoutes = ['/auth/login', '/auth/register', '/', '/trainings', '/catur']
const protectedPrefixes = [
  '/admin',
  '/staff',
  '/pegawai',
  '/instructor',
  '/pelatih',
  '/participants',
  '/peserta',
  '/vendor'
]

function redirectToLoginAndLogout(req: NextRequest, reason?: string) {
  const loginUrl = new URL('/auth/login', req.url)

  if (reason) {
    loginUrl.searchParams.set('reason', reason)
  }

  const response = NextResponse.redirect(loginUrl)

  return clearAuthCookies(response)
}

async function verifyActiveSession(req: NextRequest): Promise<boolean> {
  const sessionToken =
    ALL_SESSION_COOKIES.map(name => req.cookies.get(name)?.value).find(Boolean) ?? null

  if (!sessionToken) return false

  try {
    const checkUrl = new URL('/api/auth/session-check', req.url)
    const res = await fetch(checkUrl, {
      method: 'GET',
      headers: {
        cookie: req.headers.get('cookie') || ''
      },
      cache: 'no-store'
    })

    if (res.status === 401) return false

    return true
  } catch (error) {
    console.error('[MIDDLEWARE_SESSION_CHECK_ERROR]:', error)
    return true
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  const token = req.cookies.get(AUTH_TOKEN_COOKIE)?.value

  const isPublicRoute = publicRoutes.includes(pathname) || pathname.startsWith('/catur')
  const isProtectedRoute = protectedPrefixes.some(prefix => pathname.startsWith(prefix))

  if (isPublicRoute) {
    if (token) {
      const payload = await verifyToken(token)
      const isSessionValid = payload ? await verifyActiveSession(req) : false

      if (!payload || !isSessionValid) {
        const res = NextResponse.next()

        return clearAuthCookies(res)
      }

      if (pathname === '/auth/login' || pathname === '/auth/register') {
        return NextResponse.redirect(new URL(getDashboardUrlByRole(payload.roles), req.url))
      }
    }

    return NextResponse.next()
  }

  if (isProtectedRoute) {
    if (!token) {
      return redirectToLoginAndLogout(req)
    }

    const payload = await verifyToken(token)

    if (!payload) {
      return redirectToLoginAndLogout(req, 'invalid_token')
    }

    const isSessionValid = await verifyActiveSession(req)

    if (!isSessionValid) {
      return redirectToLoginAndLogout(req, 'session_revoked')
    }

    if (!isRoleAllowedInPath(pathname, payload.roles)) {
      return NextResponse.redirect(new URL(getDashboardUrlByRole(payload.roles), req.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)']
}
