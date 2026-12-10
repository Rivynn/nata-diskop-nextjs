import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { apiResponse } from '@/libs/response'
import {
  IntegrationError,
  IntegrationsService,
  requireAuthenticatedUserId
} from '@/services/integrations.service'
import { connectGoogleSchema } from '@/validations/integrations.schema'

export async function POST(req: NextRequest) {
  try {
    const userId = await requireAuthenticatedUserId()
    const rawBody = await req.json().catch(() => undefined)
    const parsed = connectGoogleSchema.safeParse(rawBody)

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || 'Input tidak valid.' },
        { status: 400 }
      )
    }

    const meta = {
      ipAddress: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null,
      userAgent: req.headers.get('user-agent')?.slice(0, 255) || null
    }

    const data = await IntegrationsService.connectGoogle(userId, parsed.data, meta)

    return apiResponse.success(data, 'Google ID berhasil dihubungkan.')
  } catch (error) {
    if (error instanceof IntegrationError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }

    console.error('POST /api/account/integrations/google/connect error:', error)

    return NextResponse.json({ success: false, message: 'Gagal menghubungkan Google ID.' }, { status: 500 })
  }
}
