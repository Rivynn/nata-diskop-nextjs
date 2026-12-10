import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { prisma } from '@/libs/prisma'
import { extractRequestContext } from '@/services/activity-log.service'
import { PermissionService } from '@/services/permission.service'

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

export async function GET(req: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId(req)

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Sesi tidak valid.' },
        { status: 401 }
      )
    }

    if (!(await checkIsAdmin(userId))) {
      return NextResponse.json(
        { success: false, message: 'Akses ditolak. Khusus administrator.' },
        { status: 403 }
      )
    }

    const data = await PermissionService.listOverview()

    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    console.error('GET /api/admin/access/permissions error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat data hak akses dari database.' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId(req)

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Sesi tidak valid.' },
        { status: 401 }
      )
    }

    if (!(await checkIsAdmin(userId))) {
      return NextResponse.json(
        { success: false, message: 'Akses ditolak. Khusus administrator.' },
        { status: 403 }
      )
    }

    const body = await req.json().catch(() => null)

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Payload permintaan tidak valid.' },
        { status: 400 }
      )
    }

    const reqCtx = extractRequestContext(req.headers)

    if (body.mode === 'toggle_role_permission') {
      const roleId = typeof body.roleId === 'string' ? body.roleId : ''
      const permissionId = typeof body.permissionId === 'string' ? body.permissionId : ''
      const assigned = Boolean(body.assigned)

      const result = await PermissionService.toggleRolePermission(
        roleId,
        permissionId,
        assigned,
        userId,
        reqCtx
      )

      return NextResponse.json(
        { success: result.success, message: result.message },
        { status: result.statusCode }
      )
    }

    const result = await PermissionService.createPermission(
      {
        action: String(body.action ?? ''),
        subject: String(body.subject ?? ''),
        description: typeof body.description === 'string' ? body.description : null,
        roleIds: Array.isArray(body.roleIds) ? body.roleIds : []
      },
      userId,
      reqCtx
    )

    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        ...('data' in result && result.data ? { data: result.data } : {})
      },
      { status: result.statusCode }
    )
  } catch (error) {
    console.error('POST /api/admin/access/permissions error:', error)

    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan saat menyimpan hak akses.' },
      { status: 500 }
    )
  }
}
