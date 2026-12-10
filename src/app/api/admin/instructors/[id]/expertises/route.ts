import { NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import { updateInstructorExpertisesService } from '@/services/instructor.service'

type Context = {
  params: Promise<{ id: string }>
}

export async function PUT(request: Request, context: Context) {
  try {
    const { id } = await context.params
    const body = (await request.json()) as { expertiseIds?: unknown }

    if (!Array.isArray(body.expertiseIds)) {
      return NextResponse.json(
        { message: 'expertiseIds harus berupa array' },
        { status: 400 }
      )
    }

    const expertiseIds = body.expertiseIds
      .map(Number)
      .filter(num => Number.isInteger(num) && num > 0)

    const assignedById: string | null = null

    await updateInstructorExpertisesService(
      prisma,
      id,
      expertiseIds,
      assignedById
    )
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[PUT /api/admin/instructors/[id]/expertises]', error)
    return NextResponse.json(
      { message: 'Gagal memperbarui keahlian pelatih' },
      { status: 500 }
    )
  }
}
