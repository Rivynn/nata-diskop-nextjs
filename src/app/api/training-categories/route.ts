import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  trainingCategoryService,
  TrainingCategoryServiceError
} from '@/services/trainingCategory.service'

const handleRouteError = (err: unknown, fallbackMessage: string) => {
  if (err instanceof TrainingCategoryServiceError) {
    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.statusCode }
    )
  }

  console.error(fallbackMessage, err)
  return NextResponse.json(
    { success: false, message: fallbackMessage },
    { status: 500 }
  )
}

export async function GET() {
  try {
    const data = await trainingCategoryService.list()

    return NextResponse.json({
      success: true,
      data
    })
  } catch (err) {
    return handleRouteError(err, 'Gagal memuat kategori pelatihan.')
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null)

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Payload permintaan tidak valid.' },
        { status: 400 }
      )
    }

    const actorId = await getAuthenticatedUserId(req)

    const created = await trainingCategoryService.create({
      name: typeof body.name === 'string' ? body.name : '',
      slug: typeof body.slug === 'string' ? body.slug : undefined,
      description: typeof body.description === 'string' ? body.description : null,
      status: body.status === 'inactive' ? 'inactive' : 'active',
      actorId
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Kategori pelatihan berhasil ditambahkan.',
        data: created
      },
      { status: 201 }
    )
  } catch (err) {
    return handleRouteError(err, 'Gagal menyimpan kategori pelatihan.')
  }
}
