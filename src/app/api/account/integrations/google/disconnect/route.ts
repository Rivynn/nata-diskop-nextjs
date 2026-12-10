import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { apiResponse } from '@/libs/response'
import {
  IntegrationError,
  IntegrationsService,
  requireAuthenticatedUserId
} from '@/services/integrations.service'

export async function POST(req: NextRequest) {
  try {
    const userId = await requireAuthenticatedUserId()
    const meta = {
      ipAddress: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null,
      userAgent: req.headers.get('user-agent')?.slice(0, 255) || null
    }

    const data = await IntegrationsService.disconnectGoogle(userId, meta)

    return apiResponse.success(data, 'Koneksi Google ID dilepas.')
  } catch (error) {
    if (error instanceof IntegrationError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }

    console.error('POST /api/account/integrations/google/disconnect error:', error)

    return NextResponse.json({ success: false, message: 'Gagal memutuskan Google ID.' }, { status: 500 })
  }
}
