import {
  TrainingHistoryAction,
  TrainingSessionStatus,
  TrainingStatus
} from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'

export type CalendarCategoryLabel =
  | 'Pelatihan'
  | 'Pendaftaran'
  | 'Penilaian'
  | 'Sertifikasi'
  | 'Dibatalkan'

export type ScheduleEventItem = {
  id: string
  title: string
  start: string
  end: string
  allDay: boolean
  url?: string
  display?: string
  extendedProps: {
    calendar: CalendarCategoryLabel
    trainingId: string
    trainingTitle: string
    sessionNumber: number
    instructor: string
    location: string
    room: string
    capacity: number
    description: string
    sessionStatus: TrainingSessionStatus
  }
}

export type ScheduleOptionsData = {
  trainings: {
    id: string
    title: string
    code: string
    quota: number
    defaultLocation: string
    defaultInstructor: string
  }[]
  instructors: {
    id: string
    name: string
  }[]
}

export type UpsertScheduleInput = {
  trainingId?: string
  title: string
  start: string | Date
  end?: string | Date | null
  allDay?: boolean
  calendar: CalendarCategoryLabel
  instructor?: string
  location?: string
  room?: string
  capacity?: number
  description?: string
}

function mapCategoryToSessionStatus(
  category: CalendarCategoryLabel,
  trainingStatus?: TrainingStatus
): TrainingSessionStatus {
  if (category === 'Dibatalkan') return TrainingSessionStatus.CANCELLED
  if (category === 'Sertifikasi') return TrainingSessionStatus.COMPLETED
  if (category === 'Pendaftaran') return TrainingSessionStatus.SCHEDULED
  if (trainingStatus === TrainingStatus.COMPLETED) return TrainingSessionStatus.COMPLETED
  if (trainingStatus === TrainingStatus.ONGOING) return TrainingSessionStatus.ONGOING
  return TrainingSessionStatus.SCHEDULED
}

function mapSessionToCategory(
  sessionStatus: TrainingSessionStatus,
  trainingStatus?: TrainingStatus
): CalendarCategoryLabel {
  if (sessionStatus === TrainingSessionStatus.CANCELLED || trainingStatus === TrainingStatus.CANCELLED) {
    return 'Dibatalkan'
  }
  if (sessionStatus === TrainingSessionStatus.COMPLETED && trainingStatus === TrainingStatus.COMPLETED) {
    return 'Sertifikasi'
  }
  if (trainingStatus === TrainingStatus.OPEN) {
    return 'Pendaftaran'
  }
  if (sessionStatus === TrainingSessionStatus.COMPLETED) {
    return 'Penilaian'
  }
  return 'Pelatihan'
}

function extractRoomAndLocation(rawLocation?: string | null) {
  const text = (rawLocation || '').trim()
  if (!text) {
    return { location: 'Balai Pelatihan Diskop', room: 'Ruang Pelatihan Utama' }
  }
  const parts = text.split(' - ')
  if (parts.length >= 2) {
    return {
      location: parts.slice(0, -1).join(' - ').trim(),
      room: parts[parts.length - 1].trim()
    }
  }
  return {
    location: text,
    room: 'Ruang Pelatihan Utama'
  }
}

function composeLocationString(location?: string, room?: string) {
  const loc = (location || '').trim()
  const rm = (room || '').trim()
  if (loc && rm) return `${loc} - ${rm}`
  return loc || rm || 'Balai Pelatihan Diskop'
}

export async function getScheduleOptions(): Promise<ScheduleOptionsData> {
  const [trainings, trainerProfiles] = await Promise.all([
    prisma.training.findMany({
      where: { deletedAt: null },
      orderBy: { startDate: 'desc' },
      select: {
        id: true,
        title: true,
        code: true,
        quota: true,
        sessions: {
          orderBy: { sessionNumber: 'asc' },
          take: 1,
          select: { location: true }
        },
        instructors: {
          orderBy: { isLead: 'desc' },
          take: 1,
          select: {
            trainerProfile: {
              select: {
                user: { select: { fullName: true } }
              }
            }
          }
        }
      }
    }),
    prisma.trainerProfile.findMany({
      where: { user: { deletedAt: null } },
      select: {
        id: true,
        user: { select: { fullName: true } }
      }
    })
  ])

  const instructorNames = Array.from(
    new Set(
      trainerProfiles
        .map(t => t.user?.fullName?.trim())
        .filter((name): name is string => Boolean(name))
    )
  )

  return {
    trainings: trainings.map(t => ({
      id: t.id,
      title: t.title,
      code: t.code,
      quota: t.quota,
      defaultLocation: t.sessions[0]?.location || 'Balai Pelatihan Diskop',
      defaultInstructor:
        t.instructors[0]?.trainerProfile?.user?.fullName ||
        instructorNames[0] ||
        ''
    })),
    instructors: instructorNames.map((name, idx) => ({
      id: `${idx + 1}`,
      name
    }))
  }
}

export async function getScheduleEvents(): Promise<ScheduleEventItem[]> {
  const sessions = await prisma.trainingSession.findMany({
    where: {
      training: {
        deletedAt: null
      }
    },
    orderBy: [{ sessionDate: 'asc' }, { sessionNumber: 'asc' }],
    include: {
      training: {
        select: {
          id: true,
          title: true,
          status: true,
          quota: true,
          instructors: {
            orderBy: { isLead: 'desc' },
            take: 1,
            select: {
              trainerProfile: {
                select: {
                  user: { select: { fullName: true } }
                }
              }
            }
          }
        }
      }
    }
  })

  return sessions.map(session => {
    const startDate = new Date(session.sessionDate)
    const endDate = new Date(startDate.getTime() + 4 * 60 * 60 * 1000)
    const { location, room } = extractRoomAndLocation(session.location)
    const leadInstructor =
      session.training.instructors[0]?.trainerProfile?.user?.fullName ||
      'Instruktur Pelatihan'

    const category = mapSessionToCategory(
      session.status,
      session.training.status
    )

    return {
      id: session.id,
      title: session.title,
      start: startDate.toISOString(),
      end: endDate.toISOString(),
      allDay: false,
      display: 'block',
      extendedProps: {
        calendar: category,
        trainingId: session.training.id,
        trainingTitle: session.training.title,
        sessionNumber: session.sessionNumber,
        instructor: leadInstructor,
        location,
        room,
        capacity: session.training.quota ?? 30,
        description: session.description || '',
        sessionStatus: session.status
      }
    }
  })
}

export async function createScheduleEvent(
  input: UpsertScheduleInput,
  actorId?: string | null,
  actorName = 'Administrator'
): Promise<ScheduleEventItem> {
  const training = input.trainingId
    ? await prisma.training.findUnique({ where: { id: input.trainingId } })
    : await prisma.training.findFirst({
      where: {
        deletedAt: null,
        title: { contains: input.title }
      }
    })

  const targetTraining =
    training ??
    (await prisma.training.findFirst({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' }
    }))

  if (!targetTraining) {
    throw new Error('Tidak ada data pelatihan aktif untuk mengaitkan jadwal.')
  }

  const lastSession = await prisma.trainingSession.findFirst({
    where: { trainingId: targetTraining.id },
    orderBy: { sessionNumber: 'desc' },
    select: { sessionNumber: true }
  })

  const nextSessionNumber = (lastSession?.sessionNumber ?? 0) + 1
  const sessionDate = new Date(input.start)
  const sessionStatus = mapCategoryToSessionStatus(
    input.calendar,
    targetTraining.status
  )
  const combinedLocation = composeLocationString(input.location, input.room)

  const created = await prisma.trainingSession.create({
    data: {
      trainingId: targetTraining.id,
      sessionNumber: nextSessionNumber,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      sessionDate,
      location: combinedLocation,
      status: sessionStatus
    },
    include: {
      training: {
        select: {
          id: true,
          title: true,
          status: true,
          quota: true
        }
      }
    }
  })

  if (typeof input.capacity === 'number' && input.capacity > 0) {
    await prisma.training.update({
      where: { id: targetTraining.id },
      data: { quota: input.capacity }
    })
  }

  await prisma.trainingHistory.create({
    data: {
      trainingId: targetTraining.id,
      action: TrainingHistoryAction.SESSION_CREATED,
      newValue: {
        sessionId: created.id,
        title: created.title,
        sessionDate: created.sessionDate.toISOString(),
        location: created.location,
        category: input.calendar
      },
      description: `Menambahkan jadwal sesi ${nextSessionNumber}: "${created.title}" oleh ${actorName}`,
      changedById: actorId ?? null,
      changedByName: actorName
    }
  })

  const { location, room } = extractRoomAndLocation(created.location)
  const endDate = input.end
    ? new Date(input.end)
    : new Date(sessionDate.getTime() + 4 * 60 * 60 * 1000)

  return {
    id: created.id,
    title: created.title,
    start: sessionDate.toISOString(),
    end: endDate.toISOString(),
    allDay: Boolean(input.allDay),
    display: 'block',
    extendedProps: {
      calendar: input.calendar,
      trainingId: targetTraining.id,
      trainingTitle: targetTraining.title,
      sessionNumber: created.sessionNumber,
      instructor: input.instructor || 'Instruktur Pelatihan',
      location,
      room,
      capacity: input.capacity || targetTraining.quota || 30,
      description: created.description || '',
      sessionStatus: created.status
    }
  }
}

export async function updateScheduleEvent(
  id: string,
  input: Partial<UpsertScheduleInput>,
  actorId?: string | null,
  actorName = 'Administrator'
): Promise<ScheduleEventItem> {
  const existing = await prisma.trainingSession.findUnique({
    where: { id },
    include: {
      training: {
        select: {
          id: true,
          title: true,
          status: true,
          quota: true,
          instructors: {
            orderBy: { isLead: 'desc' },
            take: 1,
            select: {
              trainerProfile: {
                select: { user: { select: { fullName: true } } }
              }
            }
          }
        }
      }
    }
  })

  if (!existing) {
    throw new Error('Jadwal sesi tidak ditemukan.')
  }

  const nextCategory: CalendarCategoryLabel =
    input.calendar ??
    mapSessionToCategory(existing.status, existing.training.status)

  const nextStatus = mapCategoryToSessionStatus(
    nextCategory,
    existing.training.status
  )

  const currentLoc = extractRoomAndLocation(existing.location)
  const nextLocationStr =
    input.location !== undefined || input.room !== undefined
      ? composeLocationString(
        input.location ?? currentLoc.location,
        input.room ?? currentLoc.room
      )
      : existing.location

  const nextStart = input.start ? new Date(input.start) : existing.sessionDate
  const nextEnd = input.end
    ? new Date(input.end)
    : new Date(nextStart.getTime() + 4 * 60 * 60 * 1000)

  const updated = await prisma.trainingSession.update({
    where: { id },
    data: {
      ...(input.trainingId ? { trainingId: input.trainingId } : {}),
      ...(input.title ? { title: input.title.trim() } : {}),
      ...(input.description !== undefined
        ? { description: input.description.trim() || null }
        : {}),
      sessionDate: nextStart,
      location: nextLocationStr,
      status: nextStatus
    }
  })

  if (typeof input.capacity === 'number' && input.capacity > 0) {
    await prisma.training.update({
      where: { id: existing.trainingId },
      data: { quota: input.capacity }
    })
  }

  await prisma.trainingHistory.create({
    data: {
      trainingId: existing.trainingId,
      action: TrainingHistoryAction.SESSION_UPDATED,
      previousValue: {
        title: existing.title,
        sessionDate: existing.sessionDate.toISOString(),
        location: existing.location,
        status: existing.status
      },
      newValue: {
        title: updated.title,
        sessionDate: updated.sessionDate.toISOString(),
        location: updated.location,
        status: updated.status,
        category: nextCategory
      },
      description: `Memperbarui jadwal sesi "${updated.title}" oleh ${actorName}`,
      changedById: actorId ?? null,
      changedByName: actorName
    }
  })

  const parsedLoc = extractRoomAndLocation(updated.location)
  const instructorName =
    input.instructor ||
    existing.training.instructors[0]?.trainerProfile?.user?.fullName ||
    'Instruktur Pelatihan'

  return {
    id: updated.id,
    title: updated.title,
    start: nextStart.toISOString(),
    end: nextEnd.toISOString(),
    allDay: Boolean(input.allDay),
    display: 'block',
    extendedProps: {
      calendar: nextCategory,
      trainingId: existing.training.id,
      trainingTitle: existing.training.title,
      sessionNumber: updated.sessionNumber,
      instructor: instructorName,
      location: parsedLoc.location,
      room: parsedLoc.room,
      capacity: input.capacity ?? existing.training.quota ?? 30,
      description: updated.description || '',
      sessionStatus: updated.status
    }
  }
}

export async function deleteScheduleEvent(
  id: string,
  actorId?: string | null,
  actorName = 'Administrator'
): Promise<void> {
  const existing = await prisma.trainingSession.findUnique({
    where: { id },
    select: { id: true, trainingId: true, title: true }
  })

  if (!existing) {
    throw new Error('Jadwal sesi tidak ditemukan.')
  }

  await prisma.trainingSession.delete({
    where: { id }
  })

  await prisma.trainingHistory.create({
    data: {
      trainingId: existing.trainingId,
      action: TrainingHistoryAction.SESSION_UPDATED,
      previousValue: { id: existing.id, title: existing.title },
      description: `Menghapus jadwal sesi "${existing.title}" oleh ${actorName}`,
      changedById: actorId ?? null,
      changedByName: actorName
    }
  })
}
