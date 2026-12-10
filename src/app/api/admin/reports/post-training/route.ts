import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import { buildReportVerificationUrl } from '@/libs/report-qr'
import {
  generatePostTrainingReportService,
  getPostTrainingReportContextService,
  PostTrainingReportServiceError
} from '@/services/post-training-report.service'

export async function GET(request: NextRequest) {
  try {
    const actorId = await getAuthenticatedUserId(request)
    const { searchParams } = new URL(request.url)

    const [contextData, report] = await Promise.all([
      getPostTrainingReportContextService(prisma, actorId),
      generatePostTrainingReportService(prisma, {
        trainingId: searchParams.get('trainingId') || 'ALL',
        sessionId: searchParams.get('sessionId') || 'ALL',
        employmentStatus: searchParams.get('employmentStatus') || 'ALL',
        hasObstacle: searchParams.get('hasObstacle') || 'ALL',
        dateFrom: searchParams.get('dateFrom') || undefined,
        dateTo: searchParams.get('dateTo') || undefined,
        search: searchParams.get('search') || undefined
      })
    ])

    const generatedAt = new Date().toISOString()

    const docNumber = `LAP-PAS-${generatedAt.slice(0, 10).replace(/-/g, '')}-${String(
      report.totals.totalResponses
    ).padStart(3, '0')}`

    const origin = new URL(request.url).origin

    const verificationUrl = buildReportVerificationUrl(origin, {
      docNumber,
      reportType: 'post-training',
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
    if (error instanceof PostTrainingReportServiceError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[GET /api/admin/reports/post-training]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat laporan pasca pelatihan' },
      { status: 500 }
    )
  }
}
