import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ProfileMediaService } from '@/services/profile-media.service'

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id } = await context.params
    const result = await ProfileMediaService.deleteMedia(userId, id)

    return NextResponse.json(
      { success: result.success, message: result.message },
      { status: result.statusCode }
    )
  } catch (error) {
    console.error('DELETE /api/account/media/[id] error:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal menghapus dokumen profil.' },
      { status: 500 }
    )
  }
}
