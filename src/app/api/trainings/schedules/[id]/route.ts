import { NextRequest, NextResponse } from 'next/server'

import {
  deleteScheduleEvent,
  updateScheduleEvent
} from '@/services/schedule.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params
    if (!id) {
      return NextResponse.json(
        { message: 'ID jadwal tidak valid.' },
        { status: 400 }
      )
    }

    const body = await req.json()
    const updated = await updateScheduleEvent(id, {
      trainingId: body.trainingId,
      title: body.title,
      start: body.start,
      end: body.end,
      allDay: body.allDay,
      calendar: body.calendar,
      instructor: body.instructor,
      location: body.location,
      room: body.room,
      capacity: body.capacity,
      description: body.description
    })

    return NextResponse.json({
      message: 'Jadwal berhasil diperbarui.',
      data: updated
    })
  } catch (error) {
    console.error('[PATCH /api/trainings/schedules/[id]]', error)
    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : 'Gagal memperbarui jadwal.'
      },
      { status: 500 }
    )
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params
    if (!id) {
      return NextResponse.json(
        { message: 'ID jadwal tidak valid.' },
        { status: 400 }
      )
    }

    await deleteScheduleEvent(id)

    return NextResponse.json({
      message: 'Jadwal berhasil dihapus.'
    })
  } catch (error) {
    console.error('[DELETE /api/trainings/schedules/[id]]', error)
    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : 'Gagal menghapus jadwal.'
      },
      { status: 500 }
    )
  }
}
