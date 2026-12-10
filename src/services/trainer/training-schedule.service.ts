import { prisma } from '@/libs/prisma'

export interface TrainerScheduleMaterialItem {
  id: string
  order: number
  type: 'TOPIC' | 'BREAK'
  title: string
  description: string | null
  instructorName: string | null
  instructorId: string | null
  isAssignedToMe: boolean
  startTime: string
  endTime: string
  durationMinutes: number
}

export interface TrainerScheduleSessionItem {
  id: string
  sessionNumber: number
  title: string
  description: string | null
  sessionDate: string
  location: string | null
  status: 'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED'
  topicCount: number
  breakCount: number
  totalDurationMinutes: number
  materials: TrainerScheduleMaterialItem[]
}

export interface TrainerTrainingScheduleData {
  training: {
    id: string
    code: string
    title: string
    batchLabel: string | null
    status: 'DRAFT' | 'OPEN' | 'ONGOING' | 'COMPLETED' | 'CANCELLED'
    method: 'OFFLINE' | 'ONLINE' | 'HYBRID'
    startDate: string | null
    endDate: string | null
  }
  myRole: 'HEAD' | 'INSTRUCTOR'
  isLead: boolean
  summary: {
    totalSessions: number
    totalTopics: number
    totalDurationMinutes: number
    myTopicsCount: number
  }
  sessions: TrainerScheduleSessionItem[]
}

export class TrainerTrainingScheduleService {
  static async getScheduleByUserAndTrainingId(userId: string, trainingId: string) {
    const trainerProfile = await prisma.trainerProfile.findUnique({
      where: { userId },
      select: { id: true }
    })

    if (!trainerProfile) {
      return {
        success: false as const,
        statusCode: 403,
        message: 'Akses ditolak. Profil pelatih tidak ditemukan.'
      }
    }

    const assignment = await prisma.trainingInstructor.findUnique({
      where: {
        trainingId_trainerProfileId: {
          trainingId,
          trainerProfileId: trainerProfile.id
        }
      },
      select: {
        role: true,
        isLead: true
      }
    })

    if (!assignment) {
      return {
        success: false as const,
        statusCode: 403,
        message: 'Anda tidak terdaftar sebagai pengajar pada kelas pelatihan ini.'
      }
    }

    const training = await prisma.training.findFirst({
      where: {
        id: trainingId,
        deletedAt: null
      },
      select: {
        id: true,
        code: true,
        title: true,
        batchLabel: true,
        status: true,
        method: true,
        startDate: true,
        endDate: true,
        sessions: {
          orderBy: { sessionNumber: 'asc' },
          select: {
            id: true,
            sessionNumber: true,
            title: true,
            description: true,
            sessionDate: true,
            location: true,
            status: true,
            materials: {
              orderBy: { order: 'asc' },
              select: {
                id: true,
                order: true,
                type: true,
                title: true,
                description: true,
                instructorName: true,
                instructorId: true,
                startTime: true,
                endTime: true,
                durationMinutes: true
              }
            }
          }
        }
      }
    })

    if (!training) {
      return {
        success: false as const,
        statusCode: 404,
        message: 'Kelas pelatihan tidak ditemukan.'
      }
    }

    let totalTopics = 0
    let totalDurationMinutes = 0
    let myTopicsCount = 0

    const sessions: TrainerScheduleSessionItem[] = training.sessions.map(session => {
      const materials: TrainerScheduleMaterialItem[] = session.materials.map(m => {
        const isAssignedToMe = m.instructorId === trainerProfile.id
        if (m.type === 'TOPIC') {
          totalTopics += 1
          totalDurationMinutes += m.durationMinutes || 0
          if (isAssignedToMe) myTopicsCount += 1
        }

        return {
          id: m.id,
          order: m.order,
          type: m.type,
          title: m.title,
          description: m.description,
          instructorName: m.instructorName,
          instructorId: m.instructorId,
          isAssignedToMe,
          startTime: m.startTime,
          endTime: m.endTime,
          durationMinutes: m.durationMinutes
        }
      })

      const topicItems = materials.filter(m => m.type === 'TOPIC')
      const breakItems = materials.filter(m => m.type === 'BREAK')
      const sessionDuration = topicItems.reduce((acc, m) => acc + (m.durationMinutes || 0), 0)

      return {
        id: session.id,
        sessionNumber: session.sessionNumber,
        title: session.title,
        description: session.description,
        sessionDate: session.sessionDate.toISOString(),
        location: session.location,
        status: session.status,
        topicCount: topicItems.length,
        breakCount: breakItems.length,
        totalDurationMinutes: sessionDuration,
        materials
      }
    })

    const data: TrainerTrainingScheduleData = {
      training: {
        id: training.id,
        code: training.code,
        title: training.title,
        batchLabel: training.batchLabel,
        status: training.status,
        method: training.method,
        startDate: training.startDate ? training.startDate.toISOString() : null,
        endDate: training.endDate ? training.endDate.toISOString() : null
      },
      myRole: assignment.role,
      isLead: assignment.isLead,
      summary: {
        totalSessions: sessions.length,
        totalTopics,
        totalDurationMinutes,
        myTopicsCount
      },
      sessions
    }

    return {
      success: true as const,
      statusCode: 200,
      data
    }
  }
}
