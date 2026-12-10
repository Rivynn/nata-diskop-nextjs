import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { prisma } from '@/libs/prisma'

export async function GET(req: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId(req)

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Sesi tidak valid atau telah berakhir.' },
        { status: 401 }
      )
    }

    const rawLimit = Number(req.nextUrl.searchParams.get('limit') || '10')
    const take = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 25) : 10

    const histories = await prisma.passwordHistory.findMany({
      where: { userId },
      orderBy: { changedAt: 'desc' },
      take,
      select: {
        id: true,
        source: true,
        note: true,
        device: true,
        browser: true,
        location: true,
        ipAddress: true,
        changedAt: true
      }
    })

    return NextResponse.json({
      success: true,
      data: histories.map(item => ({
        id: item.id,
        source: item.source,
        note: item.note,
        device: item.device,
        browser: item.browser,
        location: item.location,
        ipAddress: item.ipAddress,
        changedAt: item.changedAt.toISOString()
      }))
    })
  } catch (error) {
    console.error('GET /api/account/password/history error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat riwayat perubahan kata sandi.' },
      { status: 500 }
    )
  }
}
