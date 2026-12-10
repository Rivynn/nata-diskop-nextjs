import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { saveGeneralSettingsSchema } from '@/validations/general-settings.schema'
import {
  GeneralSettingsService,
  requireGeneralSettingsAdmin
} from '@/services/general-settings.service'
import { SystemIntegrationError } from '@/services/system-integrations.service'

function extractRequestMeta(req: NextRequest) {
  const forwardedFor = req.headers.get('x-forwarded-for')
  const ipAddress = forwardedFor ? forwardedFor.split(',')[0]?.trim() : null
  const userAgent = req.headers.get('user-agent')

  return { ipAddress, userAgent }
}

export async function GET() {
  try {
    await requireGeneralSettingsAdmin()
    const data = await GeneralSettingsService.getSettings()

    return NextResponse.json({
      success: true,
      data
    })
  } catch (error) {
    if (error instanceof SystemIntegrationError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }

    console.error('GET /api/admin/settings/general error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat pengaturan umum.' },
      { status: 500 }
    )
  }
}

export async function PUT(req: NextRequest) {
  try {
    const adminId = await requireGeneralSettingsAdmin()
    const body = await req.json().catch(() => null)
    const parsed = saveGeneralSettingsSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Data pengaturan umum tidak valid.'
        },
        { status: 400 }
      )
    }

    const updated = await GeneralSettingsService.saveSettings(
      adminId,
      parsed.data,
      extractRequestMeta(req)
    )

    return NextResponse.json({
      success: true,
      message: 'Pengaturan umum berhasil disimpan.',
      data: updated
    })
  } catch (error) {
    if (error instanceof SystemIntegrationError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }

    console.error('PUT /api/admin/settings/general error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal menyimpan pengaturan umum.' },
      { status: 500 }
    )
  }
}
