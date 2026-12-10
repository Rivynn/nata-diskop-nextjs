import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { prisma } from '@/libs/prisma'
import {
  createParticipantService,
  listAllParticipantsService,
  ParticipantServiceError,
  type ParticipantUpsertInput
} from '@/services/participant.service'

export async function GET() {
  try {
    const data = await listAllParticipantsService(prisma)

    return NextResponse.json({ success: true, data }, { status: 200 })
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Gagal memuat data seluruh peserta.'
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const actorUserId = await getAuthenticatedUserId(request)
    const body = (await request.json().catch(() => null)) as ParticipantUpsertInput | null

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Payload permintaan tidak valid.' },
        { status: 400 }
      )
    }

    const created = await createParticipantService(prisma, body, actorUserId)

    return NextResponse.json(
      {
        success: true,
        message: 'Akun peserta berhasil ditambahkan.',
        data: created
      },
      { status: 201 }
    )
  } catch (err) {
    const status = err instanceof ParticipantServiceError ? err.statusCode : 500

    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error ? err.message : 'Gagal menambahkan data peserta.'
      },
      { status }
    )
  }
}
