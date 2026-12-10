import type { NextRequest } from 'next/server'

import { verifyToken } from './jwt'
import { prisma } from './prisma'

export class SessionAuthError extends Error {
  status: number

  constructor(message: string, status = 401) {
    super(message)
    this.name = 'SessionAuthError'
    this.status = status
  }
}

export interface SessionUser {
  userId: string
  roles: string[]
  permissions: string[]
}

const normalizeRole = (role: string): string =>
  role.trim().toUpperCase().replace(/^ROLE_/, '')

const extractToken = (req: NextRequest): string | null => {
  const cookieToken = req.cookies.get('token')?.value?.trim()

  if (cookieToken) return cookieToken

  const authHeader = req.headers.get('authorization')?.trim()

  if (!authHeader) return null

  const bearerToken = authHeader.replace(/^Bearer\s+/i, '').trim()

  return bearerToken || null
}

export async function getSessionUser(req: NextRequest): Promise<SessionUser | null> {
  const token = extractToken(req)
  if (!token) return null

  const payload = await verifyToken(token)
  if (!payload?.userId) return null

  const user = await prisma.user.findFirst({
    where: {
      id: payload.userId,
      isActive: true,
      deletedAt: null
    },
    include: {
      roles: {
        include: {
          role: {
            include: {
              permissions: {
                include: {
                  permission: true
                }
              }
            }
          }
        }
      }
    }
  })

  if (!user) return null

  const roles = Array.from(
    new Set(user.roles.map(r => normalizeRole(r.role.name)).filter(Boolean))
  )

  const permissions = Array.from(
    new Set(
      user.roles.flatMap(r =>
        r.role.permissions.map(p => `${p.permission.action}:${p.permission.subject}`)
      )
    )
  )

  return {
    userId: user.id,
    roles,
    permissions
  }
}

export async function requireRoles(
  req: NextRequest,
  allowedRoles: string[]
): Promise<SessionUser> {
  const user = await getSessionUser(req)

  if (!user) {
    throw new SessionAuthError('Unauthorized', 401)
  }

  const allowedSet = new Set(allowedRoles.map(normalizeRole))
  const hasRole = user.roles.some(role => allowedSet.has(role))

  if (!hasRole) {
    throw new SessionAuthError('Forbidden: Insufficient role', 403)
  }

  return user
}

export async function requirePermission(
  req: NextRequest,
  permissionString: string
): Promise<SessionUser> {
  const user = await getSessionUser(req)

  if (!user) {
    throw new SessionAuthError('Unauthorized', 401)
  }

  if (user.roles.includes('ADMIN') || user.roles.includes('ADMIN')) {
    return user
  }

  if (!user.permissions.includes(permissionString)) {
    throw new SessionAuthError(`Forbidden: Missing permission (${permissionString})`, 403)
  }

  return user
}
