import { NextResponse } from 'next/server'

import {
  AdminDashboardService,
  type CategoryPeriod,
  type InstructorSortType
} from '@/services/admin-dashboard.service'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)

    const rawPeriod = searchParams.get('period')

    const period: CategoryPeriod =
      rawPeriod === 'quarter' || rawPeriod === 'year' || rawPeriod === 'month'
        ? rawPeriod
        : 'month'

    const rawSort = searchParams.get('sortBy')
    const sortBy: InstructorSortType =
      rawSort === 'participants' ||
      rawSort === 'rating' ||
      rawSort === 'completion' ||
      rawSort === 'trainings'
        ? rawSort
        : 'trainings'

    const search = searchParams.get('search') ?? ''

    const data = await AdminDashboardService.getDashboardData({
      period,
      sortBy,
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
    console.error('GET /api/admin/dashboard error:', error)

    return NextResponse.json(
      {
        success: false,
        message: 'Gagal memuat data dashboard admin.'
      },
      { status: 500 }
    )
  }
}
