import { NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import {
  listTrainingRegistrationsService,
  RegistrationServiceError
} from '@/services/registration.service'

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const cleanId = String(id ?? '').trim()

    const list = await listTrainingRegistrationsService(prisma)
    const found = list.find(item => item.id === cleanId)

    if (!found) {
      return NextResponse.json(
        { success: false, message: 'Data pendaftaran tidak ditemukan.' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true, data: found }, { status: 200 })
  } catch (err) {
    const status =
      err instanceof RegistrationServiceError ? err.statusCode : 500

    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Gagal memuat detail pendaftaran.'
      },
      { status }
    )
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const cleanId = String(id ?? '').trim()

    const existing = await prisma.trainingRegistration.findUnique({
      where: { id: cleanId },
      select: { id: true }
    })

    if (!existing) {
      return NextResponse.json(
        { success: false, message: 'Data pendaftaran tidak ditemukan.' },
        { status: 404 }
      )
    }

    await prisma.trainingRegistration.delete({
      where: { id: cleanId }
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Data pendaftaran berhasil dihapus.',
        data: { id: cleanId }
      },
      { status: 200 }
    )
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Gagal menghapus data pendaftaran.'
      },
      { status: 500 }
    )
  }
}
