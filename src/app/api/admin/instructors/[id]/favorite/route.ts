import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import { toggleInstructorFavoriteService } from '@/services/instructor.service'

type Context = {
  params: Promise<{ id: string }>
}

export async function POST(request: NextRequest, context: Context) {
  try {
    const { id } = await context.params
    const userId = await getAuthenticatedUserId(request)

    if (!userId) {
      return NextResponse.json(
        { message: 'Pengguna tidak terautentikasi' },
        { status: 401 }
      )
    }

    const result = await toggleInstructorFavoriteService(prisma, userId, id)

    return NextResponse.json(result)
  } catch (error) {
    console.error('[POST /api/admin/instructors/[id]/favorite]', error)
    return NextResponse.json(
      { message: 'Gagal memperbarui favorit pelatih' },
      { status: 500 }
    )
  }
}
