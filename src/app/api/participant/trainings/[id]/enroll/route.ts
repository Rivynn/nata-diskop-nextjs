import { NextRequest, NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ParticipantCatalogService } from '@/services/participant/participantCatalog.service'

type Context = {
  params: Promise<{ id: string }>
}

export async function POST(_req: NextRequest, context: Context) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id } = await context.params
    const result = await ParticipantCatalogService.enrollUser(userId, id)

    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        data: result.data
      },
      { status: result.statusCode }
    )
  } catch (error) {
    console.error('POST /api/participant/trainings/[id]/enroll error:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal memproses pendaftaran pelatihan.' },
      { status: 500 }
    )
  }
}
