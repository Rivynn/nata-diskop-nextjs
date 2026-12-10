import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { apiResponse } from '@/libs/response'
import {
  requireAdminUserId,
  SystemIntegrationError,
  SystemIntegrationService
} from '@/services/system-integrations.service'
import {
  saveSystemIntegrationSchema,
  toggleSystemIntegrationSchema
} from '@/validations/system-integrations.schema'

function getRequestMeta(req: NextRequest) {
  return {
    ipAddress: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null,
    userAgent: req.headers.get('user-agent')?.slice(0, 255) || null
  }
}

export async function GET() {
  try {
    await requireAdminUserId()
    const data = await SystemIntegrationService.listAll()

    return apiResponse.success(data, 'Konfigurasi integrasi sistem berhasil dimuat.')
  } catch (error) {
    if (error instanceof SystemIntegrationError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }

    console.error('GET /api/admin/settings/integrations error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat pengaturan integrasi sistem.' },
      { status: 500 }
    )
  }
}

export async function PUT(req: NextRequest) {
  try {
    const adminId = await requireAdminUserId()
    const body = await req.json()
    const parsed = saveSystemIntegrationSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Konfigurasi integrasi tidak valid.'
        },
        { status: 400 }
      )
    }

    const data = await SystemIntegrationService.saveConfig(adminId, parsed.data, getRequestMeta(req))

    return apiResponse.success(data, 'Konfigurasi integrasi sistem berhasil disimpan.')
  } catch (error) {
    if (error instanceof SystemIntegrationError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }

    console.error('PUT /api/admin/settings/integrations error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal menyimpan konfigurasi integrasi.' },
      { status: 500 }
    )
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const adminId = await requireAdminUserId()
    const body = await req.json()
    const parsed = toggleSystemIntegrationSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Permintaan perubahan status tidak valid.'
        },
        { status: 400 }
      )
    }

    const data = await SystemIntegrationService.toggleStatus(adminId, parsed.data, getRequestMeta(req))

    return apiResponse.success(data, 'Status layanan integrasi berhasil diperbarui.')
  } catch (error) {
    if (error instanceof SystemIntegrationError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }

    console.error('PATCH /api/admin/settings/integrations error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal mengubah status integrasi.' },
      { status: 500 }
    )
  }
}
