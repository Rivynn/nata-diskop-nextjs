import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ParticipantBookmarkService } from '@/services/participant/participantBookmark.service'

type Context = {
  params: Promise<{ trainingId: string }>
}

export async function DELETE(req: NextRequest, context: Context) {
  try {
    const userId = await getAuthenticatedUserId(req)
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { trainingId } = await context.params
    const result = await ParticipantBookmarkService.removeBookmark(userId, trainingId)

    return NextResponse.json(
      { success: result.success, message: result.message },
      { status: result.statusCode }
    )
  } catch (error) {
    console.error('DELETE /api/participant/bookmarks/[trainingId] error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal menghapus pelatihan dari daftar ditandai.' },
      { status: 500 }
    )
  }
}
