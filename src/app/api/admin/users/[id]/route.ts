import { NextRequest, NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { apiResponse } from '@/libs/response'
import { extractRequestContext } from '@/services/activity-log.service'
import { UserManagementService } from '@/services/user-management.service'

type Context = {
  params: Promise<{ id: string }>
}

export async function PATCH(request: NextRequest, context: Context) {
  try {
    const actorUserId = await getAuthenticatedUserId()

    if (!actorUserId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const canAccess = await UserManagementService.isAdmin(actorUserId)

    if (!canAccess) {
      return NextResponse.json(
        { success: false, message: 'Akses ditolak. Khusus administrator.' },
        { status: 403 }
      )
    }

    const { id } = await context.params
    const body = await request.json()
    const reqCtx = extractRequestContext(request.headers)

    const result = await UserManagementService.updateUser(id, body, actorUserId, reqCtx)

    if (result.status === 'NOT_FOUND') {
      return apiResponse.error('Pengguna tidak ditemukan.', 404)
    }

    if (result.status === 'CANNOT_CHANGE_OWN_ROLE') {
      return apiResponse.error(
        'Anda tidak diizinkan mengubah peran akun Anda sendiri.',
        403
      )
    }

    if (result.status === 'INVALID_ROLE') {
      return apiResponse.error('Role tidak valid atau tidak aktif.', 400)
    }

    return apiResponse.success(result.user, 'Data pengguna berhasil diperbarui.')
  } catch (error: any) {
    if (error?.code === 'P2002') {
      return apiResponse.error('Email, username, atau NIP sudah digunakan akun lain.', 409)
    }

    console.error('PATCH /api/admin/users/[id] error:', error)

    return apiResponse.error('Gagal memperbarui data pengguna.', 500)
  }
}

export async function DELETE(request: NextRequest, context: Context) {
  try {
    const actorUserId = await getAuthenticatedUserId()

    if (!actorUserId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const canAccess = await UserManagementService.isAdmin(actorUserId)

    if (!canAccess) {
      return NextResponse.json(
        { success: false, message: 'Akses ditolak. Khusus administrator.' },
        { status: 403 }
      )
    }

    const { id } = await context.params
    const reqCtx = extractRequestContext(request.headers)

    const result = await UserManagementService.deleteUser(id, actorUserId, reqCtx)

    if (result.status === 'NOT_FOUND') {
      return apiResponse.error('Pengguna tidak ditemukan.', 404)
    }

    if (result.status === 'CANNOT_DELETE_SELF') {
      return apiResponse.error('Anda tidak dapat menghapus akun Anda sendiri.', 400)
    }

    return apiResponse.success(null, 'Pengguna berhasil dihapus.')
  } catch (error) {
    console.error('DELETE /api/admin/users/[id] error:', error)

    return apiResponse.error('Gagal menghapus pengguna.', 500)
  }
}
