import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { createSignatureSchema } from '@/validations/signature.schema'
import {
  requireAuthenticatedSignatureUserId,
  SignatureError,
  SignatureService
} from '@/services/signature.service'

function extractRequestMeta(req: NextRequest) {
  const forwardedFor = req.headers.get('x-forwarded-for')
  const ipAddress = forwardedFor ? forwardedFor.split(',')[0]?.trim() : null
  const userAgent = req.headers.get('user-agent')

  return { ipAddress, userAgent }
}

export async function GET() {
  try {
    const userId = await requireAuthenticatedSignatureUserId()
    const data = await SignatureService.listUserVersions(userId)

    return NextResponse.json({
      success: true,
      data
    })
  } catch (error) {
    if (error instanceof SignatureError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }

    console.error('GET /api/account/signature error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat riwayat tanda tangan.' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const userId = await requireAuthenticatedSignatureUserId()
    const body = await req.json().catch(() => null)
    const parsed = createSignatureSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Data tanda tangan tidak valid.'
        },
        { status: 400 }
      )
    }

    const data = await SignatureService.createVersion(
      userId,
      parsed.data,
      extractRequestMeta(req)
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Tanda tangan berhasil disimpan sebagai versi baru.',
        data
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof SignatureError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }

    console.error('POST /api/account/signature error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal menyimpan tanda tangan.' },
      { status: 500 }
    )
  }
}
