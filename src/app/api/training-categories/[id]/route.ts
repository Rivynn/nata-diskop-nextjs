import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  trainingCategoryService,
  TrainingCategoryServiceError
} from '@/services/trainingCategory.service'

const parseCategoryId = (rawId: string): number | null => {
  const id = Number(rawId)
  return Number.isInteger(id) && id > 0 ? id : null
}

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

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await context.params
    const id = parseCategoryId(rawId)

    if (!id) {
      return NextResponse.json(
        { success: false, message: 'ID kategori tidak valid.' },
        { status: 400 }
      )
    }

    const body = await req.json().catch(() => null)

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Payload permintaan tidak valid.' },
        { status: 400 }
      )
    }

    const actorId = await getAuthenticatedUserId(req)

    const updated = await trainingCategoryService.update(id, {
      name: typeof body.name === 'string' ? body.name : undefined,
      slug: typeof body.slug === 'string' ? body.slug : undefined,
      description:
        body.description !== undefined
          ? typeof body.description === 'string'
            ? body.description
            : null
          : undefined,
      status:
        body.status === 'active' || body.status === 'inactive' ? body.status : undefined,
      isActive: typeof body.isActive === 'boolean' ? body.isActive : undefined,
      actorId
    })

    return NextResponse.json({
      success: true,
      message: 'Kategori pelatihan berhasil diperbarui.',
      data: updated
    })
  } catch (err) {
    return handleRouteError(err, 'Gagal memperbarui kategori pelatihan.')
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await context.params
    const id = parseCategoryId(rawId)

    if (!id) {
      return NextResponse.json(
        { success: false, message: 'ID kategori tidak valid.' },
        { status: 400 }
      )
    }

    const actorId = await getAuthenticatedUserId(req)
    const result = await trainingCategoryService.remove(id, actorId)

    return NextResponse.json({
      success: true,
      message: `Kategori "${result.name}" berhasil dihapus.`
    })
  } catch (err) {
    return handleRouteError(err, 'Gagal menghapus kategori pelatihan.')
  }
}
