import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { apiResponse } from '@/libs/response'
import {
  IntegrationError,
  IntegrationsService,
  requireAuthenticatedUserId
} from '@/services/integrations.service'
import {
  createBotPairingSchema,
  patchIntegrationSchema
} from '@/validations/integrations.schema'

function getRequestMeta(req: NextRequest) {
  return {
    ipAddress: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null,
    userAgent: req.headers.get('user-agent')?.slice(0, 255) || null
  }
}

export async function GET() {
  try {
    const userId = await requireAuthenticatedUserId()
    const data = await IntegrationsService.getIntegrations(userId)

    return apiResponse.success(data, 'Data integrasi berhasil dimuat.')
  } catch (error) {
    if (error instanceof IntegrationError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }

    console.error('GET /api/account/integrations error:', error)

    return NextResponse.json({ success: false, message: 'Gagal memuat data integrasi.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const userId = await requireAuthenticatedUserId()
    const body = await req.json()
    const parsed = createBotPairingSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Data pairing bot tidak valid.'
        },
        { status: 400 }
      )
    }

    const data = await IntegrationsService.createBotPairing(userId, parsed.data, getRequestMeta(req))

    return apiResponse.success(data, 'Koneksi bot berhasil dibuat.')
  } catch (error) {
    if (error instanceof IntegrationError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }

    console.error('POST /api/account/integrations error:', error)

    return NextResponse.json({ success: false, message: 'Gagal menghubungkan bot.' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const userId = await requireAuthenticatedUserId()
    const body = await req.json()
    const parsed = patchIntegrationSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Payload integrasi tidak valid.'
        },
        { status: 400 }
      )
    }

    const data = await IntegrationsService.updateIntegrationOrChannel(
      userId,
      parsed.data,
      getRequestMeta(req)
    )

    return apiResponse.success(data, 'Pengaturan integrasi diperbarui.')
  } catch (error) {
    if (error instanceof IntegrationError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }

    console.error('PATCH /api/account/integrations error:', error)

    return NextResponse.json({ success: false, message: 'Gagal memperbarui integrasi.' }, { status: 500 })
  }
}
