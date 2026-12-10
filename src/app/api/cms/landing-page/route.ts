import { NextResponse, type NextRequest } from 'next/server'

import {
  LandingPageService,
  requireLandingPageAdmin,
  DEFAULT_LANDING_PAGE_DTO
} from '@/services/landing-page.service'
import { SystemIntegrationError } from '@/services/system-integrations.service'

export async function GET() {
  const data = await LandingPageService.getLandingPage()

  return NextResponse.json({
    success: true,
    data
  })
}

export async function PUT(request: NextRequest) {
  try {
    const adminId = await requireLandingPageAdmin()
    const body = await request.json()

    const data = await LandingPageService.saveLandingPage(adminId, body, {
      ipAddress: request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? null,
      userAgent: request.headers.get('user-agent') ?? null
    })

    return NextResponse.json({
      success: true,
      data
    })
  } catch (error) {
    if (error instanceof SystemIntegrationError) {
      return NextResponse.json(
        {
          success: false,
          message: error.message
        },
        { status: error.statusCode }
      )
    }

    console.error('[PUT /api/cms/landing-page]', error)

    return NextResponse.json(
      {
        success: false,
        message: 'Gagal menyimpan konfigurasi landing page',
        data: DEFAULT_LANDING_PAGE_DTO
      },
      { status: 500 }
    )
  }
}
