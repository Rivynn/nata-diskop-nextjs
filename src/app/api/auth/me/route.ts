import { NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId()

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Sesi tidak valid.' },
        { status: 401 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        username: true,
        isActive: true,
        updatedAt: true,
        profile: {
          select: {
            avatarUrl: true,
            phone: true,
            updatedAt: true
          }
        },
        roles: {
          include: {
            role: {
              select: {
                name: true,
                panel: true
              }
            }
          }
        }
      }
    })

    if (!user || !user.isActive) {
      return NextResponse.json(
        { success: false, message: 'Pengguna tidak ditemukan atau tidak aktif.' },
        { status: 404 }
      )
    }

    const selectedRole =
      user.roles?.find(r => r.role.panel === 'ADMIN')?.role ||
      user.roles?.[0]?.role

    const primaryRole = selectedRole?.name || 'PARTICIPANT'
    const panel = selectedRole?.panel || null

    const upperRole = primaryRole.toUpperCase()
    const roleLabel =
      upperRole === 'ADMIN' || upperRole === 'SUPER_ADMIN'
        ? 'Administrator'
        : upperRole === 'STAFF' || upperRole === 'PEGAWAI'
          ? 'Pegawai'
          : primaryRole

    const rawAvatar = user.profile?.avatarUrl?.trim() || null
    const cacheStamp = (user.profile?.updatedAt ?? user.updatedAt).getTime()

    const avatarUrl = rawAvatar
      ? rawAvatar.startsWith('data:') || rawAvatar.startsWith('http')
        ? rawAvatar
        : `${rawAvatar}${rawAvatar.includes('?') ? '&' : '?'}v=${cacheStamp}`
      : null

    return NextResponse.json(
      {
        success: true,
        data: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          avatarUrl,
          phoneNumber: user.profile?.phone ?? null,
          role: primaryRole,
          panel,
          roleLabel
        }
      },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0'
        }
      }
    )
  } catch (error) {
    console.error('GET /api/auth/me error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat data profil.' },
      { status: 500 }
    )
  }
}
