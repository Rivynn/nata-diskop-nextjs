import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import { buildReportVerificationUrl } from '@/libs/report-qr'
import {
  generateTrainingsReportService,
  getTrainingReportContextService,
  ReportServiceError
} from '@/services/report.service'

export async function GET(request: NextRequest) {
  try {
    const actorId = await getAuthenticatedUserId(request)
    const { searchParams } = new URL(request.url)

    const categoryRaw = searchParams.get('categoryId')
    const categoryId =
      categoryRaw && Number.isInteger(Number(categoryRaw)) && Number(categoryRaw) > 0
        ? Number(categoryRaw)
        : undefined

    const [contextData, report] = await Promise.all([
      getTrainingReportContextService(prisma, actorId),
      generateTrainingsReportService(prisma, {
        categoryId,
        status: searchParams.get('status') || 'ALL',
        method: searchParams.get('method') || 'ALL',
        dateFrom: searchParams.get('dateFrom') || undefined,
        dateTo: searchParams.get('dateTo') || undefined,
        search: searchParams.get('search') || undefined
      })
    ])

    const generatedAt = new Date().toISOString()
    const docNumber = `LAP-TRG-${generatedAt.slice(0, 10).replace(/-/g, '')}-${String(
      report.totals.totalTrainings
    ).padStart(3, '0')}`

    const origin = new URL(request.url).origin
    const verificationUrl = buildReportVerificationUrl(origin, {
      docNumber,
      reportType: 'trainings',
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
    if (error instanceof ReportServiceError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[GET /api/admin/reports/trainings]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat laporan pelatihan' },
      { status: 500 }
    )
  }
}
