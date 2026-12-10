import { NextResponse } from 'next/server'
import { prisma } from '@/libs/prisma'
import { getInstructorFormOptionsService } from '@/services/instructorForm.service'

export async function GET() {
  try {
    const data = await getInstructorFormOptionsService(prisma)

    return NextResponse.json({ success: true, ...data })
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : 'Gagal memuat opsi form pelatih.'
      },
      { status: 500 }
    )
  }
}
