import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { extractRequestContext } from '@/services/activity-log.service'
import { RoleService } from '@/services/role.service'

const updateRoleSchema = z.object({
  displayName: z.string().trim().min(2, 'Nama role minimal 2 karakter.').max(120),
  description: z.string().trim().max(255).nullable().optional()
})

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getAuthenticatedUserId()

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Sesi tidak valid.' },
        { status: 401 }
      )
    }

    const { id } = await context.params
    const body = await request.json()
    const parsed = updateRoleSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Data role tidak valid.'
        },
        { status: 400 }
      )
    }

    const reqCtx = extractRequestContext(request.headers)
    const updated = await RoleService.updateRoleDisplay(id, parsed.data, userId, reqCtx)

    if (!updated) {
      return NextResponse.json(
        { success: false, message: 'Role tidak ditemukan.' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Role berhasil diperbarui.',
      data: updated
    })
  } catch (error) {
    console.error('PATCH /api/roles/[id] error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui role.' },
      { status: 500 }
    )
  }
}
