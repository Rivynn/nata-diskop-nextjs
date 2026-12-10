import { NextRequest, NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { extractRequestContext } from '@/services/activity-log.service'
import { SessionService } from '@/services/session.service'

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getAuthenticatedUserId()

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Sesi tidak valid.' },
        { status: 401 }
      )
    }

    const { id } = await context.params
    const reqCtx = extractRequestContext(request.headers)
    const result = await SessionService.revokeSession(id, userId, reqCtx)

    if (result.status === 'NOT_FOUND') {
      return NextResponse.json(
        { success: false, message: 'Sesi tidak ditemukan.' },
        { status: 404 }
      )
    }

    if (result.status === 'FORBIDDEN') {
      return NextResponse.json(
        { success: false, message: 'Anda tidak memiliki akses untuk memutuskan sesi ini.' },
        { status: 403 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Sesi berhasil diputuskan.'
    })
  } catch (error) {
    console.error('DELETE /api/account/sessions/[id] error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memutuskan sesi.' },
      { status: 500 }
    )
  }
}
