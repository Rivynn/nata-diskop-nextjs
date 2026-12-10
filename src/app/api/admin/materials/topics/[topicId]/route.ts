import { NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import {
  deleteMaterialTopicService,
  MaterialServiceError,
  updateMaterialTopicService
} from '@/services/material.service'

export async function PATCH(
  request: Request,
  context: { params: Promise<{ topicId: string }> }
) {
  try {
    const { topicId } = await context.params
    const body = await request.json().catch(() => ({}))

    const updated = await updateMaterialTopicService(prisma, topicId, {
      topic: body?.topic,
      instructorName: body?.instructorName,
      startTime: body?.startTime,
      endTime: body?.endTime,
      description: body?.description
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Rundown topik berhasil diperbarui.',
        data: updated
      },
      { status: 200 }
    )
  } catch (err) {
    const status = err instanceof MaterialServiceError ? err.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Gagal memperbarui rundown topik.'
      },
      { status }
    )
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ topicId: string }> }
) {
  try {
    const { topicId } = await context.params
    const deleted = await deleteMaterialTopicService(prisma, topicId)

    return NextResponse.json(
      {
        success: true,
        message: 'Topik rundown berhasil dihapus.',
        data: deleted
      },
      { status: 200 }
    )
  } catch (err) {
    const status = err instanceof MaterialServiceError ? err.statusCode : 500
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Gagal menghapus topik rundown.'
      },
      { status }
    )
  }
}
