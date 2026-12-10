import { NextRequest, NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ParticipantCertificateService } from '@/services/participant/participantCertificate.service'

type Context = {
  params: Promise<{ id: string }>
}

export async function GET(_req: NextRequest, context: Context) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id } = await context.params
    const result = await ParticipantCertificateService.getForTraining(userId, id)

    if (!result.success) {
      return NextResponse.json(
        { success: false, message: result.message },
        {
          status: result.statusCode,
          headers: { 'Cache-Control': 'no-store, max-age=0' }
        }
      )
    }

    return NextResponse.json(
      { success: true, data: result.data },
      {
        status: result.statusCode,
        headers: { 'Cache-Control': 'no-store, max-age=0' }
      }
    )
  } catch (error) {
    console.error('GET /api/participant/trainings/[id]/learning/certificate error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat data sertifikat.' },
      { status: 500 }
    )
  }
}
