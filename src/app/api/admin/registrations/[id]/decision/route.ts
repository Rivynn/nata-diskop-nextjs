import { NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import {
  RegistrationServiceError,
  updateTrainingRegistrationDecisionService
} from '@/services/registration.service'

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const cleanId = String(id ?? '').trim()

    if (!cleanId) {
      return NextResponse.json(
        { success: false, message: 'ID pendaftaran tidak valid.' },
        { status: 400 }
      )
    }

    const body = await request.json().catch(() => null)

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Payload request tidak valid.' },
        { status: 400 }
      )
    }

    const action = String(body.action ?? '').trim()
    const description = String(body.description ?? '').trim()

    if (!action || !description) {
      return NextResponse.json(
        {
          success: false,
          message: 'Field action dan description wajib diisi.'
        },
        { status: 400 }
      )
    }

    const updated = await updateTrainingRegistrationDecisionService(
      prisma,
      cleanId,
      {
        action,
        description,
        newStatus: body.newStatus,
        notes: body.notes,
        rejectionReason: body.rejectionReason
      }
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Status pendaftaran berhasil diperbarui.',
        data: updated
      },
      { status: 200 }
    )
  } catch (err) {
    const status =
      err instanceof RegistrationServiceError ? err.statusCode : 500

    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Gagal memperbarui keputusan pendaftaran.'
      },
      { status }
    )
  }
}
