import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import { buildReportVerificationUrl } from '@/libs/report-qr'
import {
  AttendanceReportServiceError,
  generateAttendancesReportService,
  getAttendanceReportContextService
} from '@/services/attendance-report.service'

export async function GET(request: NextRequest) {
  try {
    const actorId = await getAuthenticatedUserId(request)
    const { searchParams } = new URL(request.url)

    const [contextData, report] = await Promise.all([
      getAttendanceReportContextService(prisma, actorId),
      generateAttendancesReportService(prisma, {
        trainingId: searchParams.get('trainingId') || 'ALL',
        sessionId: searchParams.get('sessionId') || 'ALL',
        attendanceStatus: searchParams.get('attendanceStatus') || 'ALL',
        dateFrom: searchParams.get('dateFrom') || undefined,
        dateTo: searchParams.get('dateTo') || undefined,
        search: searchParams.get('search') || undefined
      })
    ])

    const generatedAt = new Date().toISOString()
    const docNumber = `LAP-ATT-${generatedAt.slice(0, 10).replace(/-/g, '')}-${String(
      report.totals.totalRecords
    ).padStart(3, '0')}`

    const origin = new URL(request.url).origin
    const verificationUrl = buildReportVerificationUrl(origin, {
      docNumber,
      reportType: 'attendances',
      generatedAt,
      signerName: contextData.signer?.fullName ?? 'Pejabat Berwenang',
      signerNip: contextData.signer?.nip ?? null,
      signaturePublicId: contextData.signer?.signaturePublicId ?? null,
      filterSummary: report.filterSummary,
      totalRows: report.rows.length
    })

    return NextResponse.json({
      success: true,
      docNumber,
      generatedAt,
      verificationUrl,
      ...contextData,
      report
    })
  } catch (error) {
    if (error instanceof AttendanceReportServiceError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[GET /api/admin/reports/attendances]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat laporan kehadiran' },
      { status: 500 }
    )
  }
}
