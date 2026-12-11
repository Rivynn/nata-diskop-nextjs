// src/app/api/expertises/route.ts
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { expertiseService, ExpertiseServiceError } from '@/services/expertise.service'
import { UserManagementService } from '@/services/user-management.service'

export async function GET() {
  try {
    const payload = await expertiseService.listWithInstructors()

    return NextResponse.json({
      success: true,
      data: payload
    })
  } catch (err) {
    if (err instanceof ExpertiseServiceError) {
      return NextResponse.json(
        { success: false, message: err.message },
        { status: err.statusCode }
      )
    }

    console.error('GET /api/expertises error:', err)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat data keahlian pelatih.' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const actorId = await getAuthenticatedUserId(req)

    if (!actorId) {
      return NextResponse.json(
        { success: false, message: 'Sesi tidak valid. Silakan login kembali.' },
        { status: 401 }
      )
    }

    const allowed = await UserManagementService.isAdminOrStaff(actorId)

    if (!allowed) {
      return NextResponse.json(
        { success: false, message: 'Anda tidak memiliki izin mengelola master data keahlian.' },
        { status: 403 }
      )
    }

    const body = await req.json().catch(() => null)

    const created = await expertiseService.create({
      name: typeof body?.name === 'string' ? body.name : '',
      slug: typeof body?.slug === 'string' ? body.slug : undefined,
      color: typeof body?.color === 'string' ? body.color : undefined,
      description: typeof body?.description === 'string' ? body.description : null,
      notes: typeof body?.notes === 'string' ? body.notes : null,
      instructorIds: Array.isArray(body?.instructorIds) ? body.instructorIds : [],
      actorId
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Keahlian pelatih berhasil ditambahkan.',
        data: created
      },
      { status: 201 }
    )
  } catch (err) {
    if (err instanceof ExpertiseServiceError) {
      return NextResponse.json(
        { success: false, message: err.message },
        { status: err.statusCode }
      )
    }

    console.error('POST /api/expertises error:', err)
    return NextResponse.json(
      { success: false, message: 'Gagal menyimpan keahlian pelatih.' },
      { status: 500 }
    )
  }
}
