import { NextRequest } from 'next/server'

import { prisma } from '@/libs/prisma'
import { apiResponse } from '@/libs/response'
import { ActivityLogService, extractRequestContext } from '@/services/activity-log.service'

const SESSION_COOKIE_NAMES = ['session_token', 'diskop_session', 'sid']

export async function POST(request: NextRequest) {
  const reqCtx = extractRequestContext(request.headers)

  const sessionToken =
    SESSION_COOKIE_NAMES.map(name => request.cookies.get(name)?.value).find(Boolean) ?? null

  const bearerToken = request.cookies.get('token')?.value ?? null

  try {
    const targetSession = await prisma.userSession.findFirst({
      where: {
        status: { in: ['ACTIVE', 'IDLE'] },
        ...(sessionToken
          ? { sessionToken }
          : bearerToken
            ? { sessionToken: bearerToken }
            : {})
      },
      orderBy: { lastActivityAt: 'desc' },
      select: {
        id: true,
        userId: true,
        operatingSystem: true,
        browser: true
      }
    })

    if (targetSession) {
      await prisma.userSession.update({
        where: { id: targetSession.id },
        data: {
          status: 'REVOKED',
          revokedAt: new Date()
        }
      })

      await ActivityLogService.record({
        userId: targetSession.userId,
        action: 'AUTH_LOGOUT',
        module: 'AUTH',
        description: `Logout dari perangkat ${targetSession.operatingSystem} (${targetSession.browser})`,
        metadata: {
          sessionId: targetSession.id,
          device: targetSession.operatingSystem,
          browser: targetSession.browser
        },
        ipAddress: reqCtx.ipAddress,
        userAgent: reqCtx.userAgent
      })
    }
  } catch (error) {
    console.error('Logout session revoke error:', error)
  }

  const response = apiResponse.success(null, 'Logout berhasil')

  response.cookies.delete('token')

  for (const cookieName of SESSION_COOKIE_NAMES) {
    response.cookies.delete(cookieName)
  }

  return response
}
