import { NextResponse, type NextRequest } from 'next/server'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ActivityLogService } from '@/services/activity-log.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

const ALLOWED_STATUSES = new Set(['NEW', 'READ', 'REPLIED', 'ARCHIVED', 'SPAM'])

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await context.params
    const body = await req.json().catch(() => ({}))

    const existing = await prisma.contactInquiry.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json(
        { success: false, message: 'Pesan masuk tidak ditemukan.' },
        { status: 404 }
      )
    }

    const nextStatus =
      body.status && ALLOWED_STATUSES.has(String(body.status).toUpperCase())
        ? (String(body.status).toUpperCase() as 'NEW' | 'READ' | 'REPLIED' | 'ARCHIVED' | 'SPAM')
        : undefined

    const nextNotes =
      body.adminNotes !== undefined
        ? body.adminNotes
          ? String(body.adminNotes).trim()
          : null
        : undefined

    const updated = await prisma.$transaction(async tx => {
      const record = await tx.contactInquiry.update({
        where: { id },
        data: {
          ...(nextStatus ? { status: nextStatus } : {}),
          ...(nextNotes !== undefined ? { adminNotes: nextNotes } : {})
        }
      })

      await ActivityLogService.record(
        {
          userId,
          action: 'INQUIRY_UPDATED',
          module: 'CONTACT_INQUIRY',
          description: `Memperbarui pesan masuk dari ${existing.fullName}`,
          targetType: 'ContactInquiry',
          targetId: existing.id,
          targetName: existing.fullName,
          metadata: {
            status: nextStatus ?? existing.status,
            notesUpdated: nextNotes !== undefined
          }
        },
        { tx, swallowError: false }
      )

      return record
    })

    return NextResponse.json({
      success: true,
      message: 'Pesan masuk berhasil diperbarui.',
      data: updated
    })
  } catch (error) {
    console.error('[PATCH_CONTACT_INQUIRY_ERROR]:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui pesan masuk.' },
      { status: 500 }
    )
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await context.params
    const existing = await prisma.contactInquiry.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json(
        { success: false, message: 'Pesan masuk tidak ditemukan.' },
        { status: 404 }
      )
    }

    await prisma.$transaction(async tx => {
      await tx.contactInquiry.delete({ where: { id } })

      await ActivityLogService.record(
        {
          userId,
          action: 'INQUIRY_DELETED',
          module: 'CONTACT_INQUIRY',
          description: `Menghapus pesan masuk dari ${existing.fullName} (${existing.email})`,
          targetType: 'ContactInquiry',
          targetId: existing.id,
          targetName: existing.fullName
        },
        { tx, swallowError: false }
      )
    })

    return NextResponse.json({
      success: true,
      message: 'Pesan masuk berhasil dihapus.'
    })
  } catch (error) {
    console.error('[DELETE_CONTACT_INQUIRY_ERROR]:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal menghapus pesan masuk.' },
      { status: 500 }
    )
  }
}
