import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { prisma } from '@/libs/prisma'
import { listInstructorsService } from '@/services/instructor.service'

export async function GET(req: NextRequest) {
  try {
    const currentUserId = await getAuthenticatedUserId(req)
    const result = await listInstructorsService(prisma, currentUserId)

    return NextResponse.json({
      success: true,
      instructors: result.instructors,
      expertiseCatalog: result.expertiseCatalog
    })
  } catch (error) {
    console.error('[GET /api/admin/instructors]', error)
    return NextResponse.json(
      { success: false, message: 'Gagal memuat data pelatih.' },
      { status: 500 }
    )
  }
}
