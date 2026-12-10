import { NextResponse } from 'next/server'

import { getAttendanceSummaries } from '@/services/attendance.service'

export async function GET() {
  try {
    const summaries = await getAttendanceSummaries()

    return NextResponse.json({
      data: summaries,
      summaries
    })
  } catch (error) {
    console.error('[GET /api/attendance]', error)
    return NextResponse.json(
      { message: 'Gagal memuat data kehadiran dari database.' },
      { status: 500 }
    )
  }
}
