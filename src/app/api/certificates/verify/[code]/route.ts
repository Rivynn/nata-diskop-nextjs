import { NextRequest, NextResponse } from 'next/server'

import { CertificateVerifyService } from '@/services/certificates/certificateVerify.service'

type RouteContext = {
  params: Promise<{ code: string }>
}

export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const { code } = await context.params
    const data = await CertificateVerifyService.findByCodeOrPublicId(code)

    if (!data) {
      return NextResponse.json(
        {
          success: false,
          valid: false,
          message: 'Sertifikat tidak ditemukan dalam basis data.'
        },
        { status: 404 }
      )
    }

    return NextResponse.json(
      {
        success: true,
        valid: data.status === 'ISSUED',
        data
      },
      {
        headers: { 'Cache-Control': 'no-store, max-age=0' }
      }
    )
  } catch (error) {
    console.error('GET /api/certificates/verify/[code] error:', error)

    return NextResponse.json(
      {
        success: false,
        valid: false,
        message: 'Terjadi kesalahan saat memverifikasi sertifikat.'
      },
      { status: 500 }
    )
  }
}
