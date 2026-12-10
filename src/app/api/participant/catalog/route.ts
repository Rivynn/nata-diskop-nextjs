import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ParticipantCatalogService } from '@/services/participant/participantCatalog.service'

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const result = await ParticipantCatalogService.listForUser(userId)

    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        data: result.data
      },
      {
        status: result.statusCode,
        headers: { 'Cache-Control': 'no-store, max-age=0' }
      }
    )
  } catch (error) {
    console.error('GET /api/participant/catalog error:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal memuat katalog pelatihan.' },
      { status: 500 }
    )
  }
}
