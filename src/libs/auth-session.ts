import { cookies, headers } from 'next/headers'
import type { NextRequest } from 'next/server'

import { verifyToken } from '@/libs/jwt'

export interface JwtSessionPayload {
  id?: string
  sub?: string
  userId?: string
  roles?: string[]
}

export class SessionAuthError extends Error {
  status: number

  constructor(message: string, status = 401) {
    super(message)
    this.name = 'SessionAuthError'
    this.status = status
  }
}

function extractBearerToken(headerValue?: string | null): string | null {
  if (!headerValue) return null
  const match = headerValue.match(/^Bearer\s+(.+)$/i)
  const token = match?.[1]?.trim()

  return token || null
}

export async function getAuthenticatedSession(req?: NextRequest): Promise<JwtSessionPayload | null> {
  const cookieStore = await cookies()
  const headerStore = await headers()

  const bearerToken =
    extractBearerToken(req?.headers.get('authorization')) ||
    extractBearerToken(headerStore.get('authorization'))

  const token =
    bearerToken || cookieStore.get('token')?.value || req?.cookies.get('token')?.value

  if (!token) return null

  try {
    const payload = (await verifyToken(token)) as JwtSessionPayload | null
    const userId = payload?.id ?? payload?.sub ?? payload?.userId

    if (typeof userId !== 'string' || !userId.trim()) return null

    return {
      ...payload,
      userId: userId.trim(),
      roles: Array.isArray(payload?.roles) ? payload.roles.map(r => r.trim().toUpperCase()) : []
    }
  } catch {
    return null
  }
}

export async function getAuthenticatedUserId(req?: NextRequest): Promise<string | null> {
  const session = await getAuthenticatedSession(req)

  return session?.userId ?? null
}

export async function requireSessionRoles(allowedRoles: string[], req?: NextRequest) {
  const session = await getAuthenticatedSession(req)

  if (!session?.userId) {
    throw new SessionAuthError('Unauthorized', 401)
  }

  const allowed = new Set(allowedRoles.map(r => r.trim().toUpperCase()))
  const hasAccess = (session.roles ?? []).some(role => allowed.has(role))

  if (!hasAccess) {
    throw new SessionAuthError('Forbidden', 403)
  }

  return session
}
