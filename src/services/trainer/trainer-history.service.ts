import { prisma } from '@/libs/prisma'

export interface TrainerTeachingHistoryRow {
  id: string
  recordType: 'CLASS' | 'SESSION'
  recordTypeLabel: 'Kelas Diampu' | 'Sesi Mengajar'
  trainingId: string
  trainingCode: string
  trainingTitle: string
  batchLabel: string | null
  categoryName: string | null
  method: string
  trainingStatus: string
  periodStart: string | null
  periodEnd: string | null
  assignedAt: string
  sessionId: string | null
  sessionNumber: number | null
  sessionTitle: string | null
  sessionDate: string | null
  sessionStatus: string | null
  location: string | null
  materialsCount: number
  totalDurationMinutes: number
  instructorRole: 'HEAD' | 'INSTRUCTOR'
  isLead: boolean
  roleNote: string | null
  participantCount: number
  attendanceCount: number
  certificateCount: number
  summaryNote: string
}

export class TrainerHistoryService {
  static async getHistoryByUserId(userId: string) {
    const trainerProfile = await prisma.trainerProfile.findUnique({
      where: { userId },
      select: {
        id: true,
        trainerCode: true,
        trainingAssignments: {
          where: {
            training: {
              deletedAt: null
            }
          },
          orderBy: {
            assignedAt: 'desc'
          },
          select: {
            id: true,
            role: true,
            isLead: true,
            roleNote: true,
            assignedAt: true,
            training: {
              select: {
                id: true,
                code: true,
                title: true,
                batchLabel: true,
                method: true,
                status: true,
                startDate: true,
                endDate: true,
                category: {
                  select: {
                    name: true
                  }
                },
                _count: {
                  select: {
                    participants: true,
                    sessions: true,
                    certificates: true
                  }
                },
                sessions: {
                  orderBy: {
                    sessionDate: 'desc'
                  },
                  select: {
                    id: true,
                    sessionNumber: true,
                    title: true,
                    description: true,
                    sessionDate: true,
                    location: true,
                    status: true,
                    _count: {
                      select: {
                        attendances: true
                      }
                    },
                    materials: {
                      orderBy: {
                        order: 'asc'
                      },
                      select: {
                        id: true,
                        title: true,
                        durationMinutes: true,
                        instructorId: true
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    })

    if (!trainerProfile) {
      return {
        success: false as const,
        statusCode: 403,
        message: 'Akses ditolak. Profil instruktur tidak ditemukan.'
      }
    }

    const rows: TrainerTeachingHistoryRow[] = []
    const courseOptions: Array<{
      id: string
      code: string
      title: string
      status: string
      role: 'HEAD' | 'INSTRUCTOR'
      isLead: boolean
    }> = []

    for (const assignment of trainerProfile.trainingAssignments) {
      const { training, role, isLead, roleNote, assignedAt } = assignment
      const participantCount = training._count.participants
      const certificateCount = training._count.certificates

      courseOptions.push({
        id: training.id,
        code: training.code,
        title: training.title,
        status: training.status,
        role,
        isLead
      })

      const totalAttendanceAcrossSessions = training.sessions.reduce(
        (sum, s) => sum + s._count.attendances,
        0
      )

      // 1. Baris riwayat per Kelas yang diampu pelatih
      rows.push({
        id: `class-${training.id}`,
        recordType: 'CLASS',
        recordTypeLabel: 'Kelas Diampu',
        trainingId: training.id,
        trainingCode: training.code,
        trainingTitle: training.title,
        batchLabel: training.batchLabel,
        categoryName: training.category?.name ?? null,
        method: training.method,
        trainingStatus: training.status,
        periodStart: training.startDate ? training.startDate.toISOString() : null,
        periodEnd: training.endDate ? training.endDate.toISOString() : null,
        assignedAt: assignedAt.toISOString(),
        sessionId: null,
        sessionNumber: null,
        sessionTitle: null,
        sessionDate: null,
        sessionStatus: null,
        location: null,
        materialsCount: training.sessions.reduce((sum, s) => sum + s.materials.length, 0),
        totalDurationMinutes: training.sessions.reduce(
          (sum, s) => sum + s.materials.reduce((mSum, m) => mSum + (m.durationMinutes || 0), 0),
          0
        ),
        instructorRole: role,
        isLead,
        roleNote,
        participantCount,
        attendanceCount: totalAttendanceAcrossSessions,
        certificateCount,
        summaryNote:
          roleNote ||
          `${training._count.sessions} sesi • ${participantCount} peserta • ${certificateCount} sertifikat`
      })

      // 2. Baris riwayat per Sesi mengajar pada kelas tersebut
      for (const session of training.sessions) {
        const assignedMaterials = session.materials.filter(
          m => !m.instructorId || m.instructorId === trainerProfile.id
        )
        const activeMaterials = assignedMaterials.length > 0 ? assignedMaterials : session.materials
        const durationMinutes = activeMaterials.reduce(
          (sum, m) => sum + (m.durationMinutes || 0),
          0
        )

        rows.push({
          id: `session-${session.id}`,
          recordType: 'SESSION',
          recordTypeLabel: 'Sesi Mengajar',
          trainingId: training.id,
          trainingCode: training.code,
          trainingTitle: training.title,
          batchLabel: training.batchLabel,
          categoryName: training.category?.name ?? null,
          method: training.method,
          trainingStatus: training.status,
          periodStart: training.startDate ? training.startDate.toISOString() : null,
          periodEnd: training.endDate ? training.endDate.toISOString() : null,
          assignedAt: assignedAt.toISOString(),
          sessionId: session.id,
          sessionNumber: session.sessionNumber,
          sessionTitle: session.title,
          sessionDate: session.sessionDate.toISOString(),
          sessionStatus: session.status,
          location: session.location,
          materialsCount: activeMaterials.length,
          totalDurationMinutes: durationMinutes,
          instructorRole: role,
          isLead,
          roleNote,
          participantCount,
          attendanceCount: session._count.attendances,
          certificateCount,
          summaryNote:
            session.description ||
            (activeMaterials.length > 0
              ? `Materi: ${activeMaterials.map(m => m.title).join(', ')}`
              : `Sesi ke-${session.sessionNumber} pada kelas ${training.code}`)
        })
      }
    }

    // Urutkan berdasarkan tanggal sesi / tanggal penugasan terbaru
    rows.sort((a, b) => {
      const dateA = new Date(a.sessionDate || a.assignedAt).getTime()
      const dateB = new Date(b.sessionDate || b.assignedAt).getTime()
      return dateB - dateA
    })

    const classRows = rows.filter(r => r.recordType === 'CLASS')
    const sessionRows = rows.filter(r => r.recordType === 'SESSION')

    const summary = {
      totalClassesTaught: classRows.length,
      completedClasses: classRows.filter(c => c.trainingStatus === 'COMPLETED').length,
      totalSessionsTaught: sessionRows.length,
      completedSessions: sessionRows.filter(s => s.sessionStatus === 'COMPLETED').length
    }

    return {
      success: true as const,
      statusCode: 200,
      data: {
        summary,
        courses: courseOptions,
        records: rows
      }
    }
  }
}

export type TrainerHistoryRow = TrainerTeachingHistoryRow
