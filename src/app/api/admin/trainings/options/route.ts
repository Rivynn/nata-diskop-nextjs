import { NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'

export async function GET() {
  try {
    const [rawTrainers, rawVendors, rawCategories] = await Promise.all([
      prisma.trainerProfile.findMany({
        where: { user: { deletedAt: null } },
        orderBy: [{ isVerified: 'desc' }, { user: { fullName: 'asc' } }],
        select: {
          id: true,
          trainerCode: true,
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              profile: { select: { avatarUrl: true } }
            }
          }
        }
      }),
      prisma.vendor.findMany({
        where: { deletedAt: null },
        orderBy: { companyName: 'asc' },
        select: {
          id: true,
          companyName: true
        }
      }),
      prisma.trainingCategory.findMany({
        where: { isActive: true, deletedAt: null },
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true
        }
      })
    ])

    return NextResponse.json(
      {
        success: true,
        data: {
          instructors: rawTrainers.map(t => ({
            id: t.id,
            trainerProfileId: t.id,
            name: t.user.fullName,
            email: t.user.email ?? undefined,
            avatar: t.user.profile?.avatarUrl ?? undefined
          })),
          partners: rawVendors.map(v => ({
            id: v.id,
            name: v.companyName
          })),
          categories: rawCategories.map(c => c.name)
        }
      },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    console.error('GET /api/admin/trainings/options error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat opsi master pelatihan.' },
      { status: 500 }
    )
  }
}
