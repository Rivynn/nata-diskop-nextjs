import { NextResponse } from 'next/server'

import { SignatureService } from '@/services/signature.service'

type RouteContext = {
  params: Promise<{ code: string }>
}

export async function GET(_req: Request, context: RouteContext) {
  try {
    const { code } = await context.params
    const data = await SignatureService.verifyByCode(code)

    if (!data) {
      return NextResponse.json(
        { success: false, message: 'Tanda tangan digital tidak ditemukan.' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data
    })
  } catch (error) {
    console.error('[GET /api/verify/signature/[code]]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memverifikasi tanda tangan digital.' },
      { status: 500 }
    )
  }
}
