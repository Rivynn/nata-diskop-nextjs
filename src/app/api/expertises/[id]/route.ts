import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { expertiseService, ExpertiseServiceError } from '@/services/expertise.service'
import { UserManagementService } from '@/services/user-management.service'

async function authorizeExpertiseManager(req: NextRequest) {
  const actorId = await getAuthenticatedUserId(req)
  if (!actorId) {
    return {
      ok: false as const,
      response: NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }
  }

  const allowed = await UserManagementService.isAdminOrStaff(actorId)
  if (!allowed) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { success: false, message: 'Anda tidak memiliki izin mengelola master data keahlian.' },
        { status: 403 }
      )
    }
  }

  return { ok: true as const, actorId }
}

const parseExpertiseId = (rawId: string): number | null => {
  const id = Number(rawId)

  return Number.isInteger(id) && id > 0 ? id : null
}

const handleRouteError = (err: unknown, fallbackMessage: string) => {
  if (err instanceof ExpertiseServiceError) {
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
    const id = parseExpertiseId(rawId)

    if (!id) {
      return NextResponse.json(
        { success: false, message: 'ID keahlian tidak valid.' },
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

    const auth = await authorizeExpertiseManager(req)
    if (!auth.ok) return auth.response

    const updated = await expertiseService.update(id, {
      name: typeof body.name === 'string' ? body.name : undefined,
      slug: typeof body.slug === 'string' ? body.slug : undefined,
      color: typeof body.color === 'string' ? body.color : undefined,
      description: typeof body.description === 'string' ? body.description : undefined,
      notes: typeof body.notes === 'string' ? body.notes : undefined,
      isActive: typeof body.isActive === 'boolean' ? body.isActive : undefined,
      instructorIds: Array.isArray(body.instructorIds) ? body.instructorIds : undefined,
      actorId: auth.actorId
    })

    return NextResponse.json({
      success: true,
      message: 'Keahlian pelatih berhasil diperbarui.',
      data: updated
    })
  } catch (err) {
    return handleRouteError(err, 'Gagal memperbarui keahlian pelatih.')
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await context.params
    const id = parseExpertiseId(rawId)

    if (!id) {
      return NextResponse.json(
        { success: false, message: 'ID keahlian tidak valid.' },
        { status: 400 }
      )
    }

    const auth = await authorizeExpertiseManager(req)
    if (!auth.ok) return auth.response

    const result = await expertiseService.remove(id, auth.actorId)

    return NextResponse.json({
      success: true,
      message: `"${result.name}" berhasil dihapus.`
    })
  } catch (err) {
    return handleRouteError(err, 'Gagal menghapus keahlian pelatih.')
  }
}
