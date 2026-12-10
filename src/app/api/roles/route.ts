import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { RoleService } from '@/services/role.service'

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId()

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Sesi tidak valid.' },
        { status: 401 }
      )
    }

    const data = await RoleService.getRoleCards()

    return NextResponse.json(
      {
        success: true,
        data
      },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0'
        }
      }
    )
  } catch (error) {
    console.error('GET /api/roles error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat data role.' },
      { status: 500 }
    )
  }
}
