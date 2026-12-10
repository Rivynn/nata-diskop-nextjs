import { NextRequest, NextResponse } from 'next/server'

import {
  createScheduleEvent,
  getScheduleEvents,
  getScheduleOptions
} from '@/services/schedule.service'

export async function GET() {
  try {
    const [events, options] = await Promise.all([
      getScheduleEvents(),
      getScheduleOptions()
    ])

    return NextResponse.json({
      data: events,
      events,
      options
    })
  } catch (error) {
    console.error('[GET /api/trainings/schedules]', error)
    return NextResponse.json(
      { message: 'Gagal memuat jadwal pelatihan dari database.' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    if (!body?.title || !body?.start) {
      return NextResponse.json(
        { message: 'Judul dan tanggal mulai jadwal wajib diisi.' },
        { status: 400 }
      )
    }

    const created = await createScheduleEvent({
      trainingId: body.trainingId,
      title: body.title,
      start: body.start,
      end: body.end,
      allDay: body.allDay,
      calendar: body.calendar || 'Pelatihan',
      instructor: body.instructor,
      location: body.location,
      room: body.room,
      capacity: body.capacity,
      description: body.description
    })

    return NextResponse.json(
      {
        message: 'Jadwal berhasil ditambahkan.',
        data: created
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('[POST /api/trainings/schedules]', error)
    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : 'Gagal menambahkan jadwal pelatihan.'
      },
      { status: 500 }
    )
  }
}
