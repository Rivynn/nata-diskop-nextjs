import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  EmployeeServiceError,
  resetEmployeePasswordService
} from '@/services/employee.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const currentUserId = await getAuthenticatedUserId(request)
    const { id } = await context.params
    const result = await resetEmployeePasswordService(
      prisma,
      id,
      currentUserId,
      'Administrator'
    )

    return NextResponse.json({
      success: true,
      message: 'Kata sandi pegawai berhasil direset',
      data: result
    })
  } catch (error) {
    if (error instanceof EmployeeServiceError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[POST /api/admin/employees/[id]/reset-password]', error)

    return NextResponse.json(
      { success: false, message: 'Gagal mereset kata sandi pegawai' },
      { status: 500 }
    )
  }
}
