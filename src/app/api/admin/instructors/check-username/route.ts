import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import { checkInstructorUsernameService } from '@/services/instructor.service'

export async function GET(request: NextRequest) {
  try {
    await getAuthenticatedUserId(request)
    const { searchParams } = new URL(request.url)
    const username = searchParams.get('username') || ''
    const excludeUserId = searchParams.get('excludeUserId') || undefined

    const result = await checkInstructorUsernameService(
      prisma,
      username,
      excludeUserId
    )

    return NextResponse.json(result)
  } catch (error) {
    console.error('[GET /api/admin/instructors/check-username]', error)
    return NextResponse.json(
      { available: false, message: 'Gagal memeriksa username' },
      { status: 500 }
    )
  }
}
