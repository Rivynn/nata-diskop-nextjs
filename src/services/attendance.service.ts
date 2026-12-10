import { prisma } from '@/libs/prisma'
import type {
  AttendanceHistoryEntry,
  AttendanceMethod,
  AttendanceSessionLog,
  AttendanceStatus,
  ParticipantTrainingSummary,
  TrainingStatus
} from '@/types/apps/attendanceTypes'

export type UpdateSessionAttendanceInput = {
  status: AttendanceStatus
  adminNotes?: string
  changedById?: string
  changedByName?: string
}

const statusLabelMap: Record<AttendanceStatus, string> = {
  present: 'Hadir',
  permission: 'Izin',
  sick: 'Sakit',
  absent: 'Alpa'
}

function mapPrismaAttendanceStatus(raw: unknown): AttendanceStatus {
  const val = String(raw ?? '').toUpperCase()
  if (val === 'PRESENT' || val === 'LATE') return 'present'
  if (val === 'EXCUSED') return 'permission'
  return 'absent'
}

function mapUiStatusToPrisma(status: AttendanceStatus) {
  switch (status) {
    case 'present':
      return 'PRESENT' as const
    case 'permission':
    case 'sick':
      return 'EXCUSED' as const
    case 'absent':
    default:
      return 'ABSENT' as const
  }
}

function mapTrainingStatus(raw: unknown): TrainingStatus {
  const val = String(raw ?? '').toUpperCase()
  if (val === 'DRAFT' || val === 'OPEN') return 'upcoming'
  if (val === 'COMPLETED' || val === 'CANCELLED') return 'completed'
  return 'ongoing'
}

function formatTimeHHMM(dateValue?: Date | string | null): string | null {
  if (!dateValue) return null
  const d = new Date(dateValue)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

function calculateStats(sessions: AttendanceSessionLog[]) {
  return sessions.reduce(
    (acc, session) => {
      acc[session.status] = (acc[session.status] ?? 0) + 1
      return acc
    },
    { present: 0, permission: 0, sick: 0, absent: 0 } as Record<
      AttendanceStatus,
      number
    >
  )
}

function buildSummary(
  tp: any,
  historiesByTraining: Map<string, any[]>
): ParticipantTrainingSummary {
  const user = tp.user
  const profile = user?.participantProfile
  const training = tp.training

  const leadOrFirstInstructor =
    training?.instructors?.find((inst: any) => inst.isLead) ??
    training?.instructors?.[0]
  const trainerName =
    leadOrFirstInstructor?.trainerProfile?.user?.fullName ||
    'Pelatih Belum Ditentukan'

  const rawSessions: any[] = Array.isArray(training?.sessions)
    ? training.sessions
    : []

  const attendanceMap = new Map<string, any>(
    (Array.isArray(tp.sessionAttendances) ? tp.sessionAttendances : []).map(
      (att: any) => [String(att.sessionId), att]
    )
  )

  const trainingHistories = historiesByTraining.get(String(training?.id)) ?? []

  const sessions: AttendanceSessionLog[] = rawSessions.map((sesi: any) => {
    const att = attendanceMap.get(String(sesi.id))
    const status = att ? mapPrismaAttendanceStatus(att.status) : ('absent' as AttendanceStatus)

    const sessionHistories: AttendanceHistoryEntry[] = trainingHistories
      .filter((h: any) => {
        const meta =
          h.newValue && typeof h.newValue === 'object'
            ? (h.newValue as Record<string, unknown>)
            : null
        return (
          String(meta?.sessionId ?? '') === String(sesi.id) &&
          String(meta?.participantId ?? '') === String(tp.id)
        )
      })
      .map((h: any, idx: number) => {
        const meta =
          h.newValue && typeof h.newValue === 'object'
            ? (h.newValue as Record<string, unknown>)
            : {}
        return {
          id: idx + 1,
          action: 'status_changed',
          description: h.description || `Status diubah menjadi ${statusLabelMap[status]}`,
          previousStatus: meta.previousStatus
            ? (String(meta.previousStatus) as AttendanceStatus)
            : undefined,
          newStatus: meta.newStatus
            ? (String(meta.newStatus) as AttendanceStatus)
            : status,
          notes: h.notes ?? undefined,
          changedBy: 1,
          changedByName: h.changedByName || 'Administrator',
          changedAt: h.changedAt
            ? new Date(h.changedAt).toISOString()
            : new Date().toISOString()
        }
      })

    const method: AttendanceMethod = att?.recordedBy
      ? 'manual_admin'
      : att?.checkInAt
        ? 'qrcode'
        : 'manual_trainer'

    return {
      sessionId: sesi.id as unknown as number,
      sessionNumber: Number(sesi.sessionNumber ?? 1),
      sessionTitle: String(sesi.title ?? 'Sesi Pelatihan'),
      sessionDate: sesi.sessionDate
        ? new Date(sesi.sessionDate).toISOString()
        : new Date().toISOString(),
      startTime: '08:00',
      endTime: '12:00',
      status,
      checkInTime: formatTimeHHMM(att?.checkInAt),
      checkOutTime: null,
      method,
      recordedBy: String(att?.recordedBy?.fullName ?? 'Administrator'),
      lastUpdated: att?.updatedAt
        ? new Date(att.updatedAt).toISOString()
        : sesi.updatedAt
          ? new Date(sesi.updatedAt).toISOString()
          : new Date().toISOString(),
      adminNotes: att?.notes ?? undefined,
      history: sessionHistories
    }
  })

  const attendanceStats = calculateStats(sessions)

  return {
    id: tp.id as unknown as number,
    participant: {
      id: 0,
      participantCode: String(
        profile?.participantCode ?? `PST-${String(tp.id).slice(-4).toUpperCase()}`
      ),
      fullName: String(user?.fullName ?? 'Peserta'),
      email: String(user?.email ?? '-'),
      phone: String(user?.profile?.phone ?? '-')
    },
    training: {
      trainingId: String(training?.id ?? tp.trainingId),
      trainingName: String(training?.title ?? 'Pelatihan'),
      trainingBatch: String(training?.batchLabel ?? training?.code ?? 'Batch Reguler'),
      trainingStatus: mapTrainingStatus(training?.status),
      totalSessions: rawSessions.length || 1
    },
    trainerName,
    attendanceStats,
    updatedAt: tp.updatedAt
      ? new Date(tp.updatedAt).toISOString()
      : new Date().toISOString(),
    sessions
  }
}

export async function getAttendanceSummaries(): Promise<
  ParticipantTrainingSummary[]
> {
  const [participants, histories] = await Promise.all([
    prisma.trainingParticipant.findMany({
      include: {
        user: {
          include: {
            profile: true,
            participantProfile: true
          }
        },
        training: {
          include: {
            instructors: {
              include: {
                trainerProfile: {
                  include: {
                    user: true
                  }
                }
              }
            },
            sessions: {
              orderBy: { sessionNumber: 'asc' }
            }
          }
        },
        sessionAttendances: {
          include: {
            recordedBy: {
              select: {
                id: true,
                fullName: true
              }
            }
          }
        }
      },
      orderBy: { joinedAt: 'desc' }
    }),
    prisma.trainingHistory.findMany({
      where: {
        action: 'ATTENDANCE_RECORDED'
      },
      orderBy: { changedAt: 'asc' }
    })
  ])

  const historiesByTraining = new Map<string, any[]>()
  for (const h of histories) {
    const list = historiesByTraining.get(h.trainingId) ?? []
    list.push(h)
    historiesByTraining.set(h.trainingId, list)
  }

  return participants.map(tp => buildSummary(tp, historiesByTraining))
}

export async function getAttendanceSummaryById(
  summaryId: string
): Promise<ParticipantTrainingSummary | null> {
  const tp = await prisma.trainingParticipant.findUnique({
    where: { id: summaryId },
    include: {
      user: {
        include: {
          profile: true,
          participantProfile: true
        }
      },
      training: {
        include: {
          instructors: {
            include: {
              trainerProfile: {
                include: {
                  user: true
                }
              }
            }
          },
          sessions: {
            orderBy: { sessionNumber: 'asc' }
          }
        }
      },
      sessionAttendances: {
        include: {
          recordedBy: {
            select: {
              id: true,
              fullName: true
            }
          }
        }
      }
    }
  })

  if (!tp) return null

  const histories = await prisma.trainingHistory.findMany({
    where: {
      trainingId: tp.trainingId,
      action: 'ATTENDANCE_RECORDED'
    },
    orderBy: { changedAt: 'asc' }
  })

  const map = new Map<string, any[]>([[tp.trainingId, histories]])
  return buildSummary(tp, map)
}

export async function updateSessionAttendanceService(
  summaryId: string,
  sessionId: string,
  input: UpdateSessionAttendanceInput
): Promise<ParticipantTrainingSummary> {
  const now = new Date()
  const changedByName = input.changedByName || 'Administrator'
  const notes = input.adminNotes?.trim() || null
  const prismaStatus = mapUiStatusToPrisma(input.status)

  const participant = await prisma.trainingParticipant.findUnique({
    where: { id: summaryId },
    select: { id: true, trainingId: true }
  })

  if (!participant) {
    throw new Error('Data peserta pelatihan tidak ditemukan.')
  }

  const session = await prisma.trainingSession.findUnique({
    where: { id: sessionId },
    select: { id: true, sessionNumber: true, title: true }
  })

  if (!session) {
    throw new Error('Data sesi pelatihan tidak ditemukan.')
  }

  await prisma.$transaction(async tx => {
    const existing = await tx.sessionAttendance.findUnique({
      where: {
        sessionId_participantId: {
          sessionId,
          participantId: summaryId
        }
      }
    })

    const previousUiStatus: AttendanceStatus | undefined = existing?.status
      ? mapPrismaAttendanceStatus(existing.status)
      : undefined

    await tx.sessionAttendance.upsert({
      where: {
        sessionId_participantId: {
          sessionId,
          participantId: summaryId
        }
      },
      update: {
        status: prismaStatus,
        notes,
        checkInAt:
          input.status === 'present' ? (existing?.checkInAt ?? now) : null,
        recordedById: input.changedById ?? null,
        updatedAt: now
      },
      create: {
        sessionId,
        participantId: summaryId,
        status: prismaStatus,
        notes,
        checkInAt: input.status === 'present' ? now : null,
        recordedById: input.changedById ?? null
      }
    })

    await tx.trainingHistory.create({
      data: {
        trainingId: participant.trainingId,
        action: 'ATTENDANCE_RECORDED',
        previousValue: existing ? { status: existing.status, notes: existing.notes } : undefined,
        newValue: {
          sessionId,
          participantId: summaryId,
          previousStatus: previousUiStatus ?? null,
          newStatus: input.status,
          prismaStatus,
          notes
        },
        description: previousUiStatus
          ? `Sesi ${session.sessionNumber} (${session.title}): status diubah dari ${statusLabelMap[previousUiStatus]} ke ${statusLabelMap[input.status]} oleh ${changedByName}`
          : `Sesi ${session.sessionNumber} (${session.title}): status dicatat sebagai ${statusLabelMap[input.status]} oleh ${changedByName}`,
        notes,
        changedById: input.changedById ?? null,
        changedByName,
        changedAt: now
      }
    })
  })

  const updated = await getAttendanceSummaryById(summaryId)
  if (!updated) {
    throw new Error('Data kehadiran tidak ditemukan setelah diperbarui.')
  }

  return updated
}
