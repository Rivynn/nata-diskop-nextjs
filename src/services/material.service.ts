import type { PrismaClient } from '@/generated/prisma/client'
import { TrainingMaterialType } from '@/generated/prisma/client'
import type {
  MaterialTopic,
  TrainingProgram,
  TrainingSession
} from '@/types/apps/materialTypes'

export class MaterialServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'MaterialServiceError'
    this.statusCode = statusCode
  }
}

function mapSessionStatus(
  status?: string | null,
  sessionDate?: Date | null
): 'completed' | 'ongoing' | 'upcoming' {
  const upper = String(status || '').toUpperCase()
  if (upper === 'COMPLETED') return 'completed'
  if (upper === 'ONGOING') return 'ongoing'
  if (sessionDate) {
    const now = Date.now()
    const start = new Date(sessionDate).getTime()
    if (!Number.isNaN(start) && start < now - 24 * 60 * 60 * 1000) {
      return 'completed'
    }
  }
  return 'upcoming'
}

export async function listTrainingMaterialsService(
  prisma: PrismaClient
): Promise<TrainingProgram[]> {
  const trainings = await prisma.training.findMany({
    where: { deletedAt: null },
    orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
    include: {
      sessions: {
        orderBy: [{ sessionNumber: 'asc' }, { sessionDate: 'asc' }],
        include: {
          materials: {
            orderBy: [{ order: 'asc' }, { startTime: 'asc' }, { createdAt: 'asc' }]
          }
        }
      },
      instructors: {
        orderBy: [{ isLead: 'desc' }, { assignedAt: 'asc' }],
        include: {
          trainerProfile: {
            include: {
              user: {
                select: { fullName: true }
              }
            }
          }
        }
      }
    }
  })

  return trainings.map(tr => {
    const leadOrFirstInstructor =
      tr.instructors.find(i => i.isLead) ?? tr.instructors[0]
    const primaryTrainer =
      leadOrFirstInstructor?.trainerProfile?.user?.fullName ||
      'Belum Ditentukan'

    const sessions: TrainingSession[] = (tr.sessions ?? []).map((sch, idx) => {
      const topics: MaterialTopic[] = (sch.materials ?? []).map(mat => {
        const isBreak =
          mat.type === TrainingMaterialType.BREAK ||
          /ishoma|istirahat|break/i.test(mat.title || '')

        return {
          id: mat.id,
          sessionId: sch.id,
          startTime: mat.startTime || '08:00',
          endTime: mat.endTime || '10:00',
          topic: mat.title,
          instructorName: isBreak
            ? '-'
            : mat.instructorName || primaryTrainer,
          instructorId: mat.instructorId ?? null,
          description: mat.description ?? null,
          status: isBreak ? 'break' : 'session',
          materialTitle: mat.title,
          fileUrl: null
        }
      })

      return {
        id: sch.id,
        sessionNumber: sch.sessionNumber ?? idx + 1,
        sessionTitle: sch.title || `Sesi ${sch.sessionNumber ?? idx + 1}`,
        sessionDate: sch.sessionDate.toISOString(),
        startTime: topics[0]?.startTime ?? null,
        endTime: topics[topics.length - 1]?.endTime ?? null,
        location: sch.location ?? null,
        status: mapSessionStatus(sch.status, sch.sessionDate),
        topics
      }
    })

    const totalTopics = sessions.reduce(
      (acc, s) => acc + (s.topics?.length ?? 0),
      0
    )

    return {
      id: tr.id,
      trainingId: tr.id,
      trainingCode: tr.code,
      trainingName: tr.title,
      trainingBatch: tr.batchLabel || tr.code,
      trainerName: primaryTrainer,
      totalSessions: sessions.length,
      totalTopics,
      updatedAt: tr.updatedAt.toISOString(),
      sessions
    }
  })
}

export async function updateMaterialTopicService(
  prisma: PrismaClient,
  topicId: string,
  payload: {
    topic: string
    instructorName?: string | null
    startTime?: string | null
    endTime?: string | null
    description?: string | null
  }
) {
  const cleanId = topicId.trim()
  if (!cleanId) {
    throw new MaterialServiceError('ID topik/materi tidak valid.', 400)
  }

  const existing = await prisma.trainingMaterial.findUnique({
    where: { id: cleanId },
    include: {
      session: {
        select: { trainingId: true }
      }
    }
  })

  if (!existing) {
    throw new MaterialServiceError('Data topik/materi tidak ditemukan.', 404)
  }

  const nextTitle = payload.topic?.trim()
  if (!nextTitle) {
    throw new MaterialServiceError('Nama topik wajib diisi.', 400)
  }

  const updated = await prisma.$transaction(async tx => {
    const mat = await tx.trainingMaterial.update({
      where: { id: cleanId },
      data: {
        title: nextTitle,
        instructorName:
          payload.instructorName !== undefined
            ? payload.instructorName?.trim() || null
            : existing.instructorName,
        startTime:
          payload.startTime !== undefined
            ? payload.startTime?.trim() || existing.startTime
            : existing.startTime,
        endTime:
          payload.endTime !== undefined
            ? payload.endTime?.trim() || existing.endTime
            : existing.endTime,
        description:
          payload.description !== undefined
            ? payload.description?.trim() || null
            : existing.description
      }
    })

    await tx.training.update({
      where: { id: existing.session.trainingId },
      data: { updatedAt: new Date() }
    })

    return mat
  })

  return updated
}

export async function deleteMaterialTopicService(
  prisma: PrismaClient,
  topicId: string
) {
  const cleanId = topicId.trim()
  if (!cleanId) {
    throw new MaterialServiceError('ID topik/materi tidak valid.', 400)
  }

  const existing = await prisma.trainingMaterial.findUnique({
    where: { id: cleanId },
    include: {
      session: {
        select: { trainingId: true }
      }
    }
  })

  if (!existing) {
    throw new MaterialServiceError('Data topik/materi tidak ditemukan.', 404)
  }

  await prisma.$transaction(async tx => {
    await tx.trainingMaterial.delete({
      where: { id: cleanId }
    })

    await tx.training.update({
      where: { id: existing.session.trainingId },
      data: { updatedAt: new Date() }
    })
  })

  return { id: cleanId, trainingId: existing.session.trainingId }
}
