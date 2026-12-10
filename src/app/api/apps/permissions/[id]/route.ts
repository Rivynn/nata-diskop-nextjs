import { NextResponse } from 'next/server'
import { prisma } from '@/libs/prisma'

function parsePermissionName(rawName: string): { action: string; subject: string } | null {
  const clean = rawName.trim().toLowerCase()
  if (!clean) return null

  if (clean.includes(':')) {
    const [action, ...rest] = clean.split(':')
    const subject = rest.join(':').trim().replace(/\s+/g, '_')
    if (action.trim() && subject) return { action: action.trim(), subject }
  }

  const parts = clean.split(/[\s_:]+/).filter(Boolean)
  if (parts.length >= 2) {
    const [action, ...rest] = parts
    return { action, subject: rest.join('_') }
  }

  return null
}

function formatDateIndo(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(date)
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const cleanId = String(id ?? '').trim()

    if (!cleanId) {
      return NextResponse.json(
        { success: false, message: 'ID permission tidak valid.' },
        { status: 400 }
      )
    }

    const existing = await prisma.permission.findUnique({
      where: { id: cleanId }
    })

    if (!existing) {
      return NextResponse.json(
        { success: false, message: 'Permission tidak ditemukan.' },
        { status: 404 }
      )
    }

    const body = await req.json().catch(() => null)
    const rawName = typeof body?.name === 'string' ? body.name.trim() : ''
    const parsed = rawName ? parsePermissionName(rawName) : null

    const nextAction = parsed?.action ?? existing.action
    const nextSubject = parsed?.subject ?? existing.subject

    const nextDescription =
      body?.description !== undefined
        ? typeof body.description === 'string' && body.description.trim()
          ? body.description.trim().slice(0, 255)
          : null
        : existing.description

    const updated = await prisma.permission.update({
      where: { id: cleanId },
      data: {
        action: nextAction.slice(0, 50),
        subject: nextSubject.slice(0, 80),
        description: nextDescription
      }
    })

    if (Array.isArray(body?.assignedTo)) {
      const roleNames = body.assignedTo
        .map((r: unknown) => String(r).trim().toUpperCase())
        .filter(Boolean)

      const matchingRoles = await prisma.role.findMany({
        where: { name: { in: roleNames }, deletedAt: null },
        select: { id: true }
      })

      await prisma.$transaction([
        prisma.rolePermission.deleteMany({ where: { permissionId: cleanId } }),
        ...(matchingRoles.length > 0
          ? [
            prisma.rolePermission.createMany({
              data: matchingRoles.map(r => ({
                roleId: r.id,
                permissionId: cleanId
              })),
              skipDuplicates: true
            })
          ]
          : [])
      ])
    }

    const refreshed = await prisma.permission.findUnique({
      where: { id: cleanId },
      include: {
        roles: {
          include: {
            role: { select: { name: true } }
          }
        }
      }
    })

    const assignedRoles = (refreshed?.roles ?? [])
      .map(rp => rp.role?.name?.toLowerCase() || '')
      .filter(Boolean)

    return NextResponse.json({
      success: true,
      message: 'Permission berhasil diperbarui.',
      data: {
        id: updated.id,
        name: `${updated.action}:${updated.subject}`,
        action: updated.action,
        subject: updated.subject,
        description: updated.description ?? '',
        assignedTo: assignedRoles,
        createdDate: formatDateIndo(updated.createdAt)
      }
    })
  } catch (error) {
    console.error('PATCH /api/permissions/[id] error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui permission.' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const cleanId = String(id ?? '').trim()

    if (!cleanId) {
      return NextResponse.json(
        { success: false, message: 'ID permission tidak valid.' },
        { status: 400 }
      )
    }

    const existing = await prisma.permission.findUnique({
      where: { id: cleanId }
    })

    if (!existing) {
      return NextResponse.json(
        { success: false, message: 'Permission tidak ditemukan.' },
        { status: 404 }
      )
    }

    await prisma.permission.delete({
      where: { id: cleanId }
    })

    return NextResponse.json({
      success: true,
      message: 'Permission berhasil dihapus.'
    })
  } catch (error) {
    console.error('DELETE /api/permissions/[id] error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal menghapus permission.' },
      { status: 500 }
    )
  }
}
