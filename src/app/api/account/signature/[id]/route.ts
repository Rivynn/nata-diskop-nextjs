import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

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

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await requireAuthenticatedSignatureUserId()
    const { id } = await context.params

    if (!id?.trim()) {
      return NextResponse.json({ success: false, message: 'ID versi tidak valid.' }, { status: 400 })
    }

    const data = await SignatureService.activateVersion(
      userId,
      id.trim(),
      extractRequestMeta(req)
    )

    return NextResponse.json({
      success: true,
      message: 'Versi tanda tangan aktif berhasil diperbarui.',
      data
    })
  } catch (error) {
    if (error instanceof SignatureError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }

    console.error('PATCH /api/account/signature/[id] error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal mengaktifkan versi tanda tangan.' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await requireAuthenticatedSignatureUserId()
    const { id } = await context.params

    if (!id?.trim()) {
      return NextResponse.json({ success: false, message: 'ID versi tidak valid.' }, { status: 400 })
    }

    const data = await SignatureService.deleteVersion(
      userId,
      id.trim(),
      extractRequestMeta(req)
    )

    return NextResponse.json({
      success: true,
      message: 'Versi tanda tangan berhasil dihapus.',
      data
    })
  } catch (error) {
    if (error instanceof SignatureError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }

    console.error('DELETE /api/account/signature/[id] error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal menghapus versi tanda tangan.' },
      { status: 500 }
    )
  }
}
