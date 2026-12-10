import {
  ParticipantAttendanceStatus,
  SessionAttendanceStatus,
  type PrismaClient
} from '@/generated/prisma/client'

function pickSessionAttendanceStatus(presentRate = 0.78): SessionAttendanceStatus {
  const roll = Math.random()

  if (roll < presentRate) return SessionAttendanceStatus.PRESENT
  if (roll < presentRate + 0.1) return SessionAttendanceStatus.LATE
  if (roll < presentRate + 0.15) return SessionAttendanceStatus.EXCUSED

  return SessionAttendanceStatus.ABSENT
}

function mapParticipantAttendanceStatus(
  statuses: SessionAttendanceStatus[],
  isTrainingCompleted: boolean
): ParticipantAttendanceStatus {
  if (statuses.length === 0) return ParticipantAttendanceStatus.REGISTERED

  const attendedCount = statuses.filter(
    (s) => s === SessionAttendanceStatus.PRESENT || s === SessionAttendanceStatus.LATE
  ).length

  if (attendedCount === 0) return ParticipantAttendanceStatus.ABSENT
  if (isTrainingCompleted && attendedCount / statuses.length >= 0.7) {
    return ParticipantAttendanceStatus.COMPLETED
  }

  return ParticipantAttendanceStatus.ATTENDED
}

export async function seedSessionAttendances(
  prisma: PrismaClient,
  trainingId: string,
  recordedById?: string,
  presentRate = 0.78
) {
  const training = await prisma.training.findUnique({
    where: { id: trainingId },
    select: { id: true, code: true, status: true }
  })

  if (!training) {
    throw new Error(`Training dengan id ${trainingId} tidak ditemukan`)
  }

  const sessions = await prisma.trainingSession.findMany({
    where: { trainingId: training.id },
    orderBy: { sessionNumber: 'asc' },
    select: { id: true, sessionDate: true }
  })

  const participants = await prisma.trainingParticipant.findMany({
    where: { trainingId: training.id },
    select: { id: true }
  })

  if (sessions.length === 0 || participants.length === 0) {
    console.warn(
      `⚠️ Skip seedSessionAttendances (${training.code}): sessions=${sessions.length}, participants=${participants.length}`
    )

    return
  }

  const isTrainingCompleted = training.status === 'COMPLETED'
  let totalRecords = 0

  for (const participant of participants) {
    const statusesForParticipant: SessionAttendanceStatus[] = []

    for (const session of sessions) {
      const attStatus = pickSessionAttendanceStatus(presentRate)

      statusesForParticipant.push(attStatus)

      await prisma.sessionAttendance.upsert({
        where: {
          sessionId_participantId: {
            sessionId: session.id,
            participantId: participant.id
          }
        },
        update: {
          status: attStatus,
          checkInAt:
            attStatus === SessionAttendanceStatus.PRESENT ||
            attStatus === SessionAttendanceStatus.LATE
              ? session.sessionDate
              : null,
          ...(recordedById ? { recordedById } : {})
        },
        create: {
          sessionId: session.id,
          participantId: participant.id,
          status: attStatus,
          checkInAt:
            attStatus === SessionAttendanceStatus.PRESENT ||
            attStatus === SessionAttendanceStatus.LATE
              ? session.sessionDate
              : null,
          ...(recordedById ? { recordedById } : {})
        }
      })

      totalRecords++
    }

    const nextParticipantStatus = mapParticipantAttendanceStatus(
      statusesForParticipant,
      isTrainingCompleted
    )

    await prisma.trainingParticipant.update({
      where: { id: participant.id },
      data: { attendanceStatus: nextParticipantStatus }
    })
  }

  console.log(
    `✅ Seeded ${totalRecords} session attendances (${sessions.length} sessions x ${participants.length} participants) for ${training.code}`
  )
}
