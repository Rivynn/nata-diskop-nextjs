import { NextRequest, NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'

const SESSION_COOKIE_NAMES = ['session_token', 'diskop_session', 'sid']

export async function POST(request: NextRequest) {
  try {
    const sessionToken =
      SESSION_COOKIE_NAMES.map(name => request.cookies.get(name)?.value).find(Boolean) ?? null

    if (!sessionToken) {
      return NextResponse.json({ success: false, message: 'Sesi tidak ditemukan.' }, { status: 401 })
    }

    const updated = await prisma.userSession.updateMany({
      where: {
        sessionToken,
        status: { in: ['ACTIVE', 'IDLE'] }
      },
      data: {
        status: 'ACTIVE',
        lastActivityAt: new Date()
      }
    })

    if (updated.count === 0) {
      return NextResponse.json(
        { success: false, message: 'Sesi sudah tidak aktif atau telah dicabut.' },
        { status: 401 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('POST /api/account/sessions/heartbeat error:', error)

    return NextResponse.json({ success: false, message: 'Gagal memperbarui aktivitas sesi.' }, { status: 500 })
  }
}
