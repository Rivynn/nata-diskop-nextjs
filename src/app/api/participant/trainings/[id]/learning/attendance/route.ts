import { NextRequest, NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ParticipantAttendanceService } from '@/services/participant/participantAttendance.service'

type Context = {
  params: Promise<{ id: string }>
}

export async function GET(_req: NextRequest, context: Context) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id } = await context.params
    const result = await ParticipantAttendanceService.getAttendanceState(userId, id)

    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        data: result.data
      },
      {
        status: result.statusCode,
        headers: { 'Cache-Control': 'no-store, max-age=0' }
      }
    )
  } catch (error) {
    console.error('GET /api/participant/trainings/[id]/learning/attendance error:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal memuat status absensi.' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest, context: Context) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const { id } = await context.params
    const body = await req.json().catch(() => ({}))
    const code = typeof body?.code === 'string' ? body.code : ''

    const result = await ParticipantAttendanceService.checkInByCode(userId, id, code)

    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        data: result.data
      },
      {
        status: result.statusCode,
        headers: { 'Cache-Control': 'no-store, max-age=0' }
      }
    )
  } catch (error) {
    console.error('POST /api/participant/trainings/[id]/learning/attendance error:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal memproses absensi.' },
      { status: 500 }
    )
  }
}
