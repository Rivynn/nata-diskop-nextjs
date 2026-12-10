import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { getSystemIntegrationAvailability } from '@/libs/system-integration-availability'

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId()

    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const availability = await getSystemIntegrationAvailability()

    return NextResponse.json({
      success: true,
      data: availability
    })
  } catch (error) {
    console.error('GET /api/account/integrations/availability error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat status layanan.' },
      { status: 500 }
    )
  }
}
