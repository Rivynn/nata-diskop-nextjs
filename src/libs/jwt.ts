import { SignJWT, jwtVerify } from 'jose'

export interface JwtSessionPayload {
  userId: string
  roles: string[]
  id?: string
  sub?: string
}

const DEV_FALLBACK_SECRET = 'dev-only-secret-change-in-production'

const getSecretKey = (): Uint8Array => {
  const secret = process.env.JWT_SECRET?.trim()

  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET wajib diatur di environment production.')
    }

    return new TextEncoder().encode(DEV_FALLBACK_SECRET)
  }

  return new TextEncoder().encode(secret)
}

const normalizeRoles = (roles: unknown): string[] => {
  if (!Array.isArray(roles)) return []

  return Array.from(
    new Set(
      roles
        .filter((role): role is string => typeof role === 'string')
        .map(role => role.trim().toUpperCase().replace(/^ROLE_/, ''))
        .filter(Boolean)
    )
  )
}

export async function signToken(payload: { userId: string; roles: string[] }): Promise<string> {
  const userId = payload.userId?.trim()

  if (!userId) {
    throw new Error('userId wajib diisi saat membuat token.')
  }

  const normalizedPayload = {
    userId,
    roles: normalizeRoles(payload.roles)
  }

  return await new SignJWT(normalizedPayload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('14d')
    .sign(getSecretKey())
}

export async function verifyToken(token: string): Promise<JwtSessionPayload | null> {
  if (!token || typeof token !== 'string') return null

  try {
    const { payload } = await jwtVerify(token.trim(), getSecretKey(), {
      algorithms: ['HS256']
    })

    const rawId =
      typeof payload.userId === 'string'
        ? payload.userId
        : typeof payload.id === 'string'
          ? payload.id
          : typeof payload.sub === 'string'
            ? payload.sub
            : ''

    if (!rawId.trim()) return null

    return {
      userId: rawId.trim(),
      roles: normalizeRoles(payload.roles)
    }
  } catch {
    return null
  }
}
