import { fakerID_ID as faker } from '@faker-js/faker'

import {
  ParticipantAttendanceStatus,
  UserStatus,
  type PrismaClient
} from '@/generated/prisma/client'

const ATTENDANCE_STATUSES: ParticipantAttendanceStatus[] = [
  ParticipantAttendanceStatus.COMPLETED,
  ParticipantAttendanceStatus.ATTENDED,
  ParticipantAttendanceStatus.REGISTERED,
  ParticipantAttendanceStatus.ABSENT
]

export async function seedTrainingParticipants(
  prisma: PrismaClient,
  participantCount = 180,
  minPerTraining = 8,
  maxPerTraining = 28
) {
  const users: { id: string }[] = []

  for (let i = 1; i <= participantCount; i++) {
    const seq = String(i).padStart(4, '0')
    const email = `peserta.gen.${seq}@mail.test`
    const username = `peserta_gen_${seq}`
    const fullName = faker.person.fullName()
    const avatarUrl = `/images/avatars/${((i - 1) % 24) + 1}.png`

    const user = await prisma.user.upsert({
      where: { email },
      update: {
        fullName,
        username,
        status: UserStatus.ACTIVE,
        isActive: true
      },
      create: {
        email,
        username,
        fullName,
        status: UserStatus.ACTIVE,
        isActive: true
      },
      select: { id: true }
    })

    await prisma.profile.upsert({
      where: { userId: user.id },
      update: { avatarUrl },
      create: {
        userId: user.id,
        avatarUrl,
        regencyName: 'Kota Banjarbaru',
        provinceName: 'Kalimantan Selatan'
      }
    })

    await prisma.participantProfile.upsert({
      where: { userId: user.id },
      update: {
        participantCode: `PST-${seq}`,
        batchLabel: `Batch ${Math.ceil(i / 30)}`
      },
      create: {
        userId: user.id,
        participantCode: `PST-${seq}`,
        institution: faker.company.name(),
        education: i % 2 === 0 ? 'S1' : 'SMK',
        batchLabel: `Batch ${Math.ceil(i / 30)}`
      }
    })

    users.push({ id: user.id })
  }

  const trainings = await prisma.training.findMany({
    select: { id: true, code: true }
  })

  if (trainings.length === 0 || users.length === 0) {
    console.log('⚠️ Skipped training participants: trainings or users empty')
    return
  }

  const records: {
    trainingId: string
    userId: string
    attendanceStatus: ParticipantAttendanceStatus
    joinedAt: Date
  }[] = []

  for (const training of trainings) {
    const takeCount = Math.min(
      users.length,
      faker.number.int({ min: minPerTraining, max: maxPerTraining })
    )
    const pickedUsers = faker.helpers.shuffle([...users]).slice(0, takeCount)

    // Sebagian peserta bergabung dalam 30 hari terakhir (periode tren saat ini),
    // sebagian lagi 31-90 hari lalu (periode pembanding sebelumnya)
    const recentCutoff = Math.ceil(pickedUsers.length * 0.65)

    pickedUsers.forEach((u, idx) => {
      const joinedAt =
        idx < recentCutoff
          ? faker.date.recent({ days: 30 })
          : faker.date.between({
            from: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
            to: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000)
          })

      records.push({
        trainingId: training.id,
        userId: u.id,
        attendanceStatus: ATTENDANCE_STATUSES[idx % ATTENDANCE_STATUSES.length],
        joinedAt
      })
    })
  }

  const batchSize = 250
  for (let i = 0; i < records.length; i += batchSize) {
    await prisma.trainingParticipant.createMany({
      data: records.slice(i, i + batchSize),
      skipDuplicates: true
    })
  }

  console.log(
    `✅ Seeded ${users.length} participant users & ${records.length} training_participants`
  )
}
