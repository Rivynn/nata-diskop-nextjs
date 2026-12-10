import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { prisma } from '@/libs/prisma'
import {
  ParticipantServiceError,
  verifyParticipantService
} from '@/services/participant.service'

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const viewerUserId = await getAuthenticatedUserId()
    if (!viewerUserId) {
      return NextResponse.json(
        { success: false, message: 'Sesi pengguna tidak valid.' },
        { status: 401 }
      )
    }

    const viewer = await prisma.user.findUnique({
      where: { id: viewerUserId },
      select: {
        roles: {
          where: { role: { isActive: true } },
          select: { role: { select: { name: true } } }
        }
      }
    })

    const roleSet = new Set(
      (viewer?.roles ?? []).map(r => r.role.name.trim().toUpperCase())
    )
    const allowed =
      roleSet.has('ADMIN') ||
      roleSet.has('SUPER_ADMIN') ||
      roleSet.has('SUPERADMIN') ||
      roleSet.has('STAFF') ||
      roleSet.has('PEGAWAI')

    if (!allowed) {
      return NextResponse.json(
        {
          success: false,
          message: 'Hanya Admin atau Pegawai yang dapat memverifikasi peserta.'
        },
        { status: 403 }
      )
    }

    const { id } = await context.params
    const body = await req.json().catch(() => ({}))

    const updated = await verifyParticipantService(
      prisma,
      id,
      {
        verificationStatus: body?.verificationStatus ?? 'VERIFIED',
        verificationNotes: body?.verificationNotes,
        activateAccount: body?.activateAccount
      },
      viewerUserId
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Status verifikasi peserta berhasil diperbarui.',
        data: updated
      },
      { status: 200 }
    )
  } catch (err) {
    const status = err instanceof ParticipantServiceError ? err.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error ? err.message : 'Gagal memverifikasi akun peserta.'
      },
      { status }
    )
  }
}
