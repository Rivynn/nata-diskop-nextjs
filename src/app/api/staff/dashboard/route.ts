import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  StaffDashboardService,
  type StaffCategoryPeriod
} from '@/services/staff/staff-dashboard.service'

export async function GET(request: Request) {
  try {
    const userId = await getAuthenticatedUserId()

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Sesi tidak valid.' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const rawPeriod = searchParams.get('period')
    const period: StaffCategoryPeriod =
      rawPeriod === 'quarter' || rawPeriod === 'year' || rawPeriod === 'month'
        ? rawPeriod
        : 'month'
    const search = searchParams.get('search') ?? ''

    const data = await StaffDashboardService.getDashboardData(userId, {
      period,
      search
    })

    return NextResponse.json(
      {
        success: true,
        data
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, max-age=0'
        }
      }
    )
  } catch (error) {
    console.error('GET /api/staff/dashboard error:', error)

    return NextResponse.json(
      {
        success: false,
        message: 'Gagal memuat data dashboard pegawai.'
      },
      { status: 500 }
    )
  }
}
