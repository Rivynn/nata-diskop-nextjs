import { NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import { listTrainingRegistrationsService } from '@/services/registration.service'

export async function GET() {
  try {
    const data = await listTrainingRegistrationsService(prisma)

    return NextResponse.json(
      {
        success: true,
        data
      },
      { status: 200 }
    )
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Gagal memuat data pendaftaran pelatihan.'
      },
      { status: 500 }
    )
  }
}
