import { NextRequest, NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { apiResponse } from '@/libs/response'
import { extractRequestContext } from '@/services/activity-log.service'
import { UserManagementService } from '@/services/user-management.service'

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId()

    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const canAccess = await UserManagementService.isAdminOrStaff(userId)

    if (!canAccess) {
      return NextResponse.json(
        { success: false, message: 'Akses ditolak. Khusus administrator atau pegawai.' },
        { status: 403 }
      )
    }

    const payload = await UserManagementService.getUsersAndStats()

    return NextResponse.json(
      {
        success: true,
        currentUserId: userId,
        data: payload.users,
        stats: payload.stats
      },
      {
        headers: { 'Cache-Control': 'no-store, max-age=0' }
      }
    )
  } catch (error) {
    console.error('GET /api/admin/users error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat data pengguna.' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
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

    const body = await request.json()
    const reqCtx = extractRequestContext(request.headers)

    if (!body?.fullName || !body?.username || !body?.email || !body?.role) {
      return apiResponse.error('Nama lengkap, username, email, dan role wajib diisi.', 400)
    }

    const result = await UserManagementService.createUser(body, actorUserId, reqCtx)

    if (result.status === 'INVALID_ROLE') {
      return apiResponse.error('Role yang dipilih tidak valid atau tidak aktif.', 400)
    }

    return apiResponse.success(result.user, 'Pengguna berhasil ditambahkan.', 201)
  } catch (error: any) {
    if (error?.code === 'P2002') {
      return apiResponse.error('Email, username, atau NIP sudah terdaftar.', 409)
    }

    console.error('POST /api/admin/users error:', error)

    return apiResponse.error('Gagal menambahkan pengguna.', 500)
  }
}
