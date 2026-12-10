import { NextRequest, NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'

const SESSION_COOKIE_NAMES = ['session_token', 'diskop_session', 'sid']

export async function GET(request: NextRequest) {
  try {
    const sessionToken =
      SESSION_COOKIE_NAMES.map(name => request.cookies.get(name)?.value).find(Boolean) ?? null

    if (!sessionToken) {
      return NextResponse.json(
        { valid: false, reason: 'NO_SESSION' },
        { status: 401 }
      )
    }

    const session = await prisma.userSession.findUnique({
      where: { sessionToken },
      select: {
        id: true,
        status: true,
        lastActivityAt: true,
        user: {
          select: {
            isActive: true
          }
        }
      }
    })

    // Jika sesi tidak ada, sudah dicabut admin (REVOKED), expired, atau akun dinonaktifkan
    if (
      !session ||
      session.status === 'REVOKED' ||
      session.status === 'EXPIRED' ||
      !session.user.isActive
    ) {
      return NextResponse.json(
        { valid: false, reason: session?.status || 'REVOKED' },
        { status: 401 }
      )
    }

    // Perbarui lastActivityAt & pastikan status ACTIVE (throttle 15 detik agar hemat query)
    const now = new Date()
    const diffMs = now.getTime() - new Date(session.lastActivityAt).getTime()

    if (diffMs > 15 * 1000 || session.status !== 'ACTIVE') {
      await prisma.userSession.update({
        where: { id: session.id },
        data: {
          status: 'ACTIVE',
          lastActivityAt: now
        }
      })
    }

    return NextResponse.json(
      { valid: true, sessionId: session.id },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0'
        }
      }
    )
  } catch (error) {
    console.error('GET /api/auth/session-check error:', error)

    return NextResponse.json(
      { valid: false, reason: 'SERVER_ERROR' },
      { status: 500 }
    )
  }
}
