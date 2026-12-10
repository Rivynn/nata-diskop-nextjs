import {
  PostTrainingEmploymentStatus,
  PostTrainingSessionStatus,
  TrainingHistoryAction,
  type PrismaClient
} from '@/generated/prisma/client'

export async function seedPostTraining(
  prisma: PrismaClient,
  adminUserId?: string
) {
  const actorId = adminUserId ?? null
  const actor = actorId
    ? await prisma.user.findUnique({
      where: { id: actorId },
      select: { fullName: true }
    })
    : null
  const actorName = actor?.fullName ?? 'System Seeder'

  const trainings = await prisma.training.findMany({
    where: {
      deletedAt: null,
      status: {
        in: ['COMPLETED', 'ONGOING']
      }
    },
    orderBy: { startDate: 'asc' },
    include: {
      participants: {
        include: {
          user: {
            include: {
              participantProfile: true,
              profile: true
            }
          }
        }
      }
    }
  })

  if (trainings.length === 0) {
    console.log('⚠️ Skipped post-training seeding: no COMPLETED or ONGOING trainings found.')
    return
  }

  let sessionCount = 0
  let responseCount = 0

  for (let tIdx = 0; tIdx < trainings.length; tIdx++) {
    const training = trainings[tIdx]
    const now = new Date()

    const sessionStatus: PostTrainingSessionStatus =
      training.status === 'COMPLETED'
        ? tIdx % 3 === 0
          ? PostTrainingSessionStatus.CLOSED
          : PostTrainingSessionStatus.OPEN
        : PostTrainingSessionStatus.DRAFT

    const openedAt =
      sessionStatus === PostTrainingSessionStatus.DRAFT
        ? null
        : training.endDate ?? new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

    const closedAt =
      sessionStatus === PostTrainingSessionStatus.CLOSED ? now : null

    const code = `PTS-${training.code}`
    const title = `Monitoring Pasca Pelatihan — ${training.title}`

    const session = await prisma.postTrainingSession.upsert({
      where: { code },
      update: {
        trainingId: training.id,
        title,
        description: `Evaluasi penempatan kerja, pengembangan usaha, dan kendala alumni setelah mengikuti ${training.title}.`,
        status: sessionStatus,
        openedAt,
        closedAt,
        openedById: openedAt ? actorId : null,
        closedById: closedAt ? actorId : null,
        updatedById: actorId
      },
      create: {
        code,
        trainingId: training.id,
        title,
        description: `Evaluasi penempatan kerja, pengembangan usaha, dan kendala alumni setelah mengikuti ${training.title}.`,
        status: sessionStatus,
        openedAt,
        closedAt,
        openedById: openedAt ? actorId : null,
        closedById: closedAt ? actorId : null,
        createdById: actorId,
        updatedById: actorId
      },
      select: { id: true, code: true, status: true }
    })

    sessionCount++

    // Seed respons hanya untuk sesi yang sudah OPEN atau CLOSED dan memiliki peserta
    if (
      sessionStatus !== PostTrainingSessionStatus.DRAFT &&
      training.participants.length > 0
    ) {
      const sampleParticipants = training.participants.slice(0, 15)

      for (let pIdx = 0; pIdx < sampleParticipants.length; pIdx++) {
        const participant = sampleParticipants[pIdx]
        const profile = participant.user?.participantProfile
        const userRegency =
          participant.user?.profile?.regencyName || 'Kota Banjarbaru'

        const mod = (pIdx + tIdx) % 4
        let employmentStatus: PostTrainingEmploymentStatus =
          PostTrainingEmploymentStatus.EMPLOYED
        let isEmployed = true
        let companyName: string | null =
          profile?.companyName || 'CV Borneo Digital Mandiri'
        let jobTitle: string | null = profile?.position || 'Staf Operasional'
        let workSector: string | null = profile?.businessField || 'Jasa & Teknologi'
        let startedWorkingAt: Date | null = new Date(
          now.getTime() - (10 + pIdx) * 24 * 60 * 60 * 1000
        )
        let hasObstacle = pIdx % 3 === 0
        let obstacleCategory: string | null = hasObstacle
          ? 'Akses Permodalan & Alat'
          : null
        let obstacleDescription: string | null = hasObstacle
          ? 'Membutuhkan dukungan perangkat kerja dan pendampingan lanjutan.'
          : null
        let supportNeeded: string | null = hasObstacle
          ? 'Fasilitasi mentoring lanjutan dan akses permodalan/perangkat.'
          : 'Informasi lowongan kerja dan jejaring mitra industri.'

        if (mod === 1) {
          employmentStatus = PostTrainingEmploymentStatus.SELF_EMPLOYED
          isEmployed = true
          companyName = profile?.businessName || `Usaha Mandiri ${participant.user?.fullName ?? 'Alumni'}`
          jobTitle = 'Pemilik Usaha'
          workSector = profile?.businessField || 'UMKM & Perdagangan'
        } else if (mod === 2) {
          employmentStatus = PostTrainingEmploymentStatus.UNEMPLOYED
          isEmployed = false
          companyName = null
          jobTitle = null
          workSector = null
          startedWorkingAt = null
          hasObstacle = true
          obstacleCategory = 'Penempatan Kerja'
          obstacleDescription = 'Masih menunggu panggilan wawancara atau pembukaan posisi yang sesuai.'
          supportNeeded = 'Job matching dengan perusahaan mitra dan pelatihan lanjutan.'
        } else if (mod === 3) {
          employmentStatus = PostTrainingEmploymentStatus.STUDYING
          isEmployed = false
          companyName = profile?.institution || null
          jobTitle = null
          workSector = 'Pendidikan'
          startedWorkingAt = null
          hasObstacle = false
          obstacleCategory = null
          obstacleDescription = null
          supportNeeded = 'Kesempatan magang paruh waktu sesuai bidang pelatihan.'
        }

        await prisma.postTrainingResponse.upsert({
          where: {
            sessionId_participantId: {
              sessionId: session.id,
              participantId: participant.id
            }
          },
          update: {
            employmentStatus,
            isEmployed,
            companyName,
            jobTitle,
            workSector,
            workLocation: userRegency,
            startedWorkingAt,
            hasObstacle,
            obstacleCategory,
            obstacleDescription,
            supportNeeded,
            additionalNotes: 'Data respons pasca pelatihan hasil seeding.'
          },
          create: {
            sessionId: session.id,
            trainingId: training.id,
            participantId: participant.id,
            employmentStatus,
            isEmployed,
            companyName,
            jobTitle,
            workSector,
            workLocation: userRegency,
            startedWorkingAt,
            hasObstacle,
            obstacleCategory,
            obstacleDescription,
            supportNeeded,
            additionalNotes: 'Data respons pasca pelatihan hasil seeding.'
          }
        })

        responseCount++
      }
    }

    const historyAction =
      sessionStatus === PostTrainingSessionStatus.CLOSED
        ? TrainingHistoryAction.POST_TRAINING_CLOSED
        : TrainingHistoryAction.POST_TRAINING_OPENED

    await prisma.trainingHistory.create({
      data: {
        trainingId: training.id,
        action: historyAction,
        newValue: {
          sessionId: session.id,
          code: session.code,
          status: session.status
        },
        description: `Seed sesi pasca pelatihan ${session.code} (${session.status}) untuk ${training.code}`,
        changedById: actorId,
        changedByName: actorName
      }
    })
  }

  console.log(
    `✅ Seeded ${sessionCount} post-training sessions and ${responseCount} responses`
  )
}
