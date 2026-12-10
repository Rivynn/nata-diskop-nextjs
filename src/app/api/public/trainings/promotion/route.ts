import { NextResponse } from 'next/server'

import { LandingPageService } from '@/services/landing-page.service'

export const dynamic = 'force-dynamic'

export async function GET() {
  const data = await LandingPageService.getPromotionTrainings()

  return NextResponse.json({
    success: true,
    data
  })
}
