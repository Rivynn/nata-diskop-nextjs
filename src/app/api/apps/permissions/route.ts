import { NextResponse } from 'next/server'
import { prisma } from '@/libs/prisma'

function parsePermissionName(rawName: string): { action: string; subject: string } | null {
  const clean = rawName.trim().toLowerCase()
  if (!clean) return null

  // Mendukung format "view:users", "view_users", atau "view users"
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

export async function GET() {
  try {
    const permissions = await prisma.permission.findMany({
      orderBy: [{ subject: 'asc' }, { action: 'asc' }],
      include: {
        roles: {
          include: {
            role: {
              select: {
                name: true,
                displayName: true
              }
            }
          }
        }
      }
    })

    const formatted = permissions.map(perm => {
      const assignedRoles = perm.roles
        .map(rp => rp.role?.name?.toLowerCase() || '')
        .filter(Boolean)

      return {
        id: perm.id,
        name: `${perm.action}:${perm.subject}`,
        action: perm.action,
        subject: perm.subject,
        description: perm.description ?? '',
        assignedTo: assignedRoles.length > 0 ? assignedRoles : ['administrator'],
        createdDate: formatDateIndo(perm.createdAt)
      }
    })

    return NextResponse.json({
      success: true,
      data: formatted
    })
  } catch (error) {
    console.error('GET /api/permissions error:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal memuat daftar permission.' },
      { status: 500 }
    )
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null)
    const rawName = String(body?.name ?? body?.permissionName ?? '').trim()
    const description =
      typeof body?.description === 'string' && body.description.trim()
        ? body.description.trim()
        : null
    const roleNames: string[] = Array.isArray(body?.assignedTo)
      ? body.assignedTo.map((r: unknown) => String(r).trim().toUpperCase()).filter(Boolean)
      : []

    const parsed = parsePermissionName(rawName)
    if (!parsed) {
      return NextResponse.json(
        {
          success: false,
          message: 'Format permission tidak valid. Gunakan format seperti "view:users" atau "manage:trainings".'
        },
        { status: 400 }
      )
    }

    const existing = await prisma.permission.findUnique({
      where: {
        action_subject: {
          action: parsed.action,
          subject: parsed.subject
        }
      }
    })

    if (existing) {
      return NextResponse.json(
        { success: false, message: `Permission "${parsed.action}:${parsed.subject}" sudah ada.` },
        { status: 409 }
      )
    }

    const created = await prisma.permission.create({
      data: {
        action: parsed.action.slice(0, 50),
        subject: parsed.subject.slice(0, 80),
        description: description ? description.slice(0, 255) : null
      }
    })

    if (roleNames.length > 0) {
      const roles = await prisma.role.findMany({
        where: { name: { in: roleNames }, deletedAt: null },
        select: { id: true }
      })

      if (roles.length > 0) {
        await prisma.rolePermission.createMany({
          data: roles.map(r => ({
            roleId: r.id,
            permissionId: created.id
          })),
          skipDuplicates: true
        })
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Permission berhasil ditambahkan.',
        data: {
          id: created.id,
          name: `${created.action}:${created.subject}`,
          action: created.action,
          subject: created.subject,
          description: created.description ?? '',
          assignedTo: roleNames.map(r => r.toLowerCase()),
          createdDate: formatDateIndo(created.createdAt)
        }
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('POST /api/permissions error:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal menambahkan permission.' },
      { status: 500 }
    )
  }
}
