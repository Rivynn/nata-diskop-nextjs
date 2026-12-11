import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { CardVerifyService } from '@/services/verify/card-verify.service'

type RouteContext = {
  params: Promise<{ code: string }>
}

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { code } = await context.params
    const type = req.nextUrl.searchParams.get('type')
    const trainingCode = req.nextUrl.searchParams.get('training')

    const data = await CardVerifyService.verifyCard(code, { type, trainingCode })

    if (!data) {
      return NextResponse.json(
        { success: false, message: 'Kartu peserta atau pelatih tidak ditemukan.' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data
    })
  } catch (error) {
    console.error('[GET /api/verify/card/[code]]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memverifikasi kartu.' },
      { status: 500 }
    )
  }
}
