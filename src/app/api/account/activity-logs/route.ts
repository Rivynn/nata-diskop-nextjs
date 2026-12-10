import { NextRequest, NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ActivityLogService } from '@/services/activity-log.service'

export async function GET(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId()

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Sesi tidak valid.' },
        { status: 401 }
      )
    }

    const moduleParam = request.nextUrl.searchParams.get('module')
    const limitParam = request.nextUrl.searchParams.get('limit')

    const result = await ActivityLogService.getUserActivityLogs(userId, {
      module: moduleParam,
      limit: limitParam ? Number(limitParam) : 40
    })

    if (!result) {
      return NextResponse.json(
        { success: false, message: 'Pengguna tidak ditemukan.' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      {
        success: true,
        data: result
      },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0'
        }
      }
    )
  } catch (error) {
    console.error('GET /api/account/activity-logs error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat log aktivitas.' },
      { status: 500 }
    )
  }
}
