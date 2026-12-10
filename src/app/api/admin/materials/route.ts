import { NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import { listTrainingMaterialsService } from '@/services/material.service'

export async function GET() {
  try {
    const data = await listTrainingMaterialsService(prisma)
    return NextResponse.json({ success: true, data }, { status: 200 })
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Gagal memuat jadwal dan materi pelatihan.'
      },
      { status: 500 }
    )
  }
}
