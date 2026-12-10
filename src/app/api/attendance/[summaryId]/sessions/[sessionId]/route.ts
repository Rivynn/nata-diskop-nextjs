import type { NextRequest} from 'next/server';
import { NextResponse } from 'next/server'

import { updateSessionAttendanceService } from '@/services/attendance.service'
import type { AttendanceStatus } from '@/types/apps/attendanceTypes'

type RouteContext = {
  params: Promise<{
    summaryId: string
    sessionId: string
  }>
}

const VALID_STATUSES: AttendanceStatus[] = [
  'present',
  'permission',
  'sick',
  'absent'
]

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const { summaryId, sessionId } = await context.params

    if (!summaryId || !sessionId) {
      return NextResponse.json(
        { message: 'ID peserta pelatihan atau ID sesi tidak valid.' },
        { status: 400 }
      )
    }

    const body = (await req.json().catch(() => null)) as {
      status?: unknown
      adminNotes?: unknown
      notes?: unknown
      changedByName?: unknown
    } | null

    const nextStatus = String(body?.status ?? '') as AttendanceStatus

    if (!VALID_STATUSES.includes(nextStatus)) {
      return NextResponse.json(
        { message: 'Status kehadiran tidak valid.' },
        { status: 400 }
      )
    }

    const rawNotes =
      typeof body?.adminNotes === 'string'
        ? body.adminNotes
        : typeof body?.notes === 'string'
          ? body.notes
          : ''

    const updatedSummary = await updateSessionAttendanceService(
      summaryId,
      sessionId,
      {
        status: nextStatus,
        adminNotes: rawNotes,
        changedByName:
          typeof body?.changedByName === 'string'
            ? body.changedByName
            : 'Administrator'
      }
    )

    return NextResponse.json({
      message: 'Kehadiran berhasil diperbarui.',
      data: updatedSummary
    })
  } catch (error) {
    console.error(
      '[PATCH /api/attendance/[summaryId]/sessions/[sessionId]]',
      error
    )

    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : 'Gagal memperbarui data kehadiran.'
      },
      { status: 500 }
    )
  }
}



