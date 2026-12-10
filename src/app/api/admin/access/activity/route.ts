import { NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ActivityLogService } from '@/services/activity-log.service'

async function checkIsAdmin(userId: string): Promise<boolean> {
  const userRoles = await prisma.userRole.findMany({
    where: { userId },
    include: {
      role: {
        select: {
          name: true,
          panel: true,
          isActive: true
        }
      }
    }
  })

  return userRoles.some(
    ur =>
      ur.role.isActive &&
      (ur.role.panel === 'ADMIN' ||
        ur.role.name.toUpperCase() === 'ADMIN' ||
        ur.role.name.toUpperCase() === 'SUPER_ADMIN')
  )
}

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId()

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Sesi tidak valid.' },
        { status: 401 }
      )
    }

    const isAdmin = await checkIsAdmin(userId)

    if (!isAdmin) {
      return NextResponse.json(
        { success: false, message: 'Akses ditolak. Khusus administrator.' },
        { status: 403 }
      )
    }

    const data = await ActivityLogService.getAllActivityLogs(200)

    return NextResponse.json(
      { success: true, data },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0'
        }
      }
    )
  } catch (error) {
    console.error('GET /api/admin/access/activity error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat log aktivitas.' },
      { status: 500 }
    )
  }
}
