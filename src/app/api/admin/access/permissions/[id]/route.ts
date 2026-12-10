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

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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

    const { id } = await context.params
    const body = await req.json().catch(() => null)

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Payload permintaan tidak valid.' },
        { status: 400 }
      )
    }

    const result = await PermissionService.updatePermission(
      id,
      {
        action: typeof body.action === 'string' ? body.action : undefined,
        subject: typeof body.subject === 'string' ? body.subject : undefined,
        description: body.description !== undefined ? (body.description as string | null) : undefined,
        roleIds: Array.isArray(body.roleIds) ? body.roleIds : undefined
      },
      userId,
      extractRequestContext(req.headers)
    )

    return NextResponse.json(
      { success: result.success, message: result.message },
      { status: result.statusCode }
    )
  } catch (error) {
    console.error('PATCH /api/admin/access/permissions/[id] error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui hak akses.' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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

    const { id } = await context.params

    const result = await PermissionService.deletePermission(
      id,
      userId,
      extractRequestContext(req.headers)
    )

    return NextResponse.json(
      { success: result.success, message: result.message },
      { status: result.statusCode }
    )
  } catch (error) {
    console.error('DELETE /api/admin/access/permissions/[id] error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal menghapus hak akses.' },
      { status: 500 }
    )
  }
}
