import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { LandingPageService, requireLandingPageAdmin } from '@/services/landing-page.service'
import { SystemIntegrationError } from '@/services/system-integrations.service'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    await requireLandingPageAdmin()
    const data = await LandingPageService.getTrainingsShowcaseAdminData()

    return NextResponse.json({
      success: true,
      data
    })
  } catch (error) {
    if (error instanceof SystemIntegrationError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[GET /api/admin/cms/trainings-showcase]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat konfigurasi showcase pelatihan.' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const adminId = await requireLandingPageAdmin()
    const body = (await request.json().catch(() => ({}))) as {
      featuredTrainingEnabled?: boolean
      promotionEnabled?: boolean
      featuredTraining?: Record<string, unknown>
      promotion?: Record<string, unknown>
      showcaseItems?: unknown
      syncFeaturedFlag?: boolean
    }

    const data = await LandingPageService.saveTrainingsShowcase(adminId, body, {
      ipAddress:
        request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? null,
      userAgent: request.headers.get('user-agent') ?? null
    })

    return NextResponse.json({
      success: true,
      message: 'Konfigurasi showcase & jadwal tayang pelatihan berhasil disimpan.',
      data
    })
  } catch (error) {
    if (error instanceof SystemIntegrationError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[PUT /api/admin/cms/trainings-showcase]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal menyimpan konfigurasi showcase pelatihan.' },
      { status: 500 }
    )
  }
}
