import {
  ParticipantAttendanceStatus,
  RegistrationHistoryAction,
  RegistrationStatus,
  type PrismaClient
} from '@/generated/prisma/client'

type SeedTrainingEnrollmentOptions = {
  trainingId: string
  participantUserIds?: string[]
  registrationsPerTraining?: number
}

function pickRegistrationStatus(): RegistrationStatus {
  const roll = Math.random()

  if (roll < 0.55) return RegistrationStatus.APPROVED
  if (roll < 0.72) return RegistrationStatus.PENDING
  if (roll < 0.82) return RegistrationStatus.WAITLISTED
  if (roll < 0.92) return RegistrationStatus.REJECTED

  return RegistrationStatus.CANCELLED
}

function mapRegStatusToHistoryAction(status: RegistrationStatus): RegistrationHistoryAction {
  switch (status) {
    case RegistrationStatus.APPROVED:
      return RegistrationHistoryAction.APPROVED
    case RegistrationStatus.REJECTED:
      return RegistrationHistoryAction.REJECTED
    case RegistrationStatus.WAITLISTED:
      return RegistrationHistoryAction.WAITLISTED
    case RegistrationStatus.CANCELLED:
      return RegistrationHistoryAction.CANCELLED
    default:
      return RegistrationHistoryAction.SUBMITTED
  }
}

export async function seedTrainingEnrollments(
  prisma: PrismaClient,
  actorUserId?: string,
  options: SeedTrainingEnrollmentOptions = { trainingId: '' }
) {
  const { trainingId, registrationsPerTraining = 35 } = options

  if (!trainingId) {
    throw new Error('trainingId wajib diisi pada seedTrainingEnrollments')
  }

  const training = await prisma.training.findUnique({
    where: { id: trainingId },
    select: { id: true, code: true, status: true }
  })

  if (!training) {
    throw new Error(`Training dengan id ${trainingId} tidak ditemukan`)
  }

  const actor = actorUserId
    ? await prisma.user.findUnique({
      where: { id: actorUserId },
      select: { id: true, fullName: true }
    })
    : null

  const actorName = actor?.fullName ?? 'System Seeder'

  const candidateUsers =
    options.participantUserIds && options.participantUserIds.length > 0
      ? await prisma.user.findMany({
        where: { id: { in: options.participantUserIds } },
        select: { id: true, fullName: true }
      })
      : await prisma.user.findMany({
        where: { participantProfile: { isNot: null } },
        take: registrationsPerTraining * 2,
        select: { id: true, fullName: true }
      })

  const shuffled = [...candidateUsers].sort(() => Math.random() - 0.5)
  const selectedUsers = shuffled.slice(0, Math.min(registrationsPerTraining, shuffled.length))

  const approvedUserIds: string[] = []

  for (let i = 0; i < selectedUsers.length; i++) {
    const targetUser = selectedUsers[i]
    const regStatus = pickRegistrationStatus()
    const registrationCode = `REG-${training.code}-${String(i + 1).padStart(3, '0')}`
    const isReviewed = regStatus !== RegistrationStatus.PENDING

    const registration = await prisma.trainingRegistration.upsert({
      where: {
        trainingId_userId: {
          trainingId: training.id,
          userId: targetUser.id
        }
      },
      update: {
        registrationStatus: regStatus,
        reviewedAt: isReviewed ? new Date() : null,
        reviewedById: isReviewed ? (actor?.id ?? null) : null,
        reviewedByName: isReviewed ? actorName : null,
        rejectionReason:
          regStatus === RegistrationStatus.REJECTED
            ? 'Kuota atau persyaratan belum terpenuhi'
            : null
      },
      create: {
        registrationCode,
        trainingId: training.id,
        userId: targetUser.id,
        registrationStatus: regStatus,
        reviewedAt: isReviewed ? new Date() : null,
        reviewedById: isReviewed ? (actor?.id ?? null) : null,
        reviewedByName: isReviewed ? actorName : null,
        rejectionReason:
          regStatus === RegistrationStatus.REJECTED
            ? 'Kuota atau persyaratan belum terpenuhi'
            : null
      }
    })

    const existingHistoryCount = await prisma.registrationHistory.count({
      where: { registrationId: registration.id }
    })

    if (existingHistoryCount === 0) {
      await prisma.registrationHistory.create({
        data: {
          registrationId: registration.id,
          action: RegistrationHistoryAction.SUBMITTED,
          previousStatus: null,
          newStatus: RegistrationStatus.PENDING,
          description: 'Pendaftaran pelatihan dikirim oleh peserta',
          changedById: targetUser.id,
          changedByName: targetUser.fullName
        }
      })

      if (isReviewed) {
        await prisma.registrationHistory.create({
          data: {
            registrationId: registration.id,
            action: mapRegStatusToHistoryAction(regStatus),
            previousStatus: RegistrationStatus.PENDING,
            newStatus: regStatus,
            description: `Status pendaftaran diubah menjadi ${regStatus}`,
            changedById: actor?.id ?? null,
            changedByName: actorName
          }
        })
      }
    }

    if (regStatus === RegistrationStatus.APPROVED) {
      approvedUserIds.push(targetUser.id)

      await prisma.trainingParticipant.upsert({
        where: {
          trainingId_userId: {
            trainingId: training.id,
            userId: targetUser.id
          }
        },
        update: {},
        create: {
          trainingId: training.id,
          userId: targetUser.id,
          attendanceStatus: ParticipantAttendanceStatus.REGISTERED
        }
      })
    }
  }

  console.log(
    `✅ Seeded ${selectedUsers.length} registrations (${approvedUserIds.length} approved) for ${training.code}`
  )

  return approvedUserIds
}
