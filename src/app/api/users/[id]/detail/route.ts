import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { extractRequestContext } from '@/services/activity-log.service'
import { UserDetailService } from '@/services/user-detail.service'

type RouteParams = {
  params: Promise<{ id: string }>
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const viewerUserId = await getAuthenticatedUserId()

    if (!viewerUserId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id } = await params
    const result = await UserDetailService.getUserDetail(id, viewerUserId)

    if (!result.ok) {
      return NextResponse.json(
        { success: false, message: result.message },
        { status: result.status }
      )
    }

    return NextResponse.json(
      { success: true, data: result.data },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    console.error('GET /api/users/[id]/detail error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat detail profil pengguna.' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const actorUserId = await getAuthenticatedUserId()

    if (!actorUserId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id } = await params
    const body = (await request.json().catch(() => ({}))) as {
      isActive?: unknown
      reason?: string
    }

    if (typeof body.isActive !== 'boolean') {
      return NextResponse.json(
        { success: false, message: 'Field isActive wajib berupa boolean.' },
        { status: 400 }
      )
    }

    const meta = extractRequestContext(request.headers)
    const result = await UserDetailService.toggleUserActiveStatus(
      id,
      actorUserId,
      body.isActive,
      body.reason,
      meta
    )

    if (!result.ok) {
      return NextResponse.json(
        { success: false, message: result.message },
        { status: result.status }
      )
    }

    return NextResponse.json({
      success: true,
      message: body.isActive ? 'Akun pengguna berhasil diaktifkan.' : 'Akun pengguna berhasil dinonaktifkan.'
    })
  } catch (error) {
    console.error('PATCH /api/users/[id]/detail error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui status akun pengguna.' },
      { status: 500 }
    )
  }
}
