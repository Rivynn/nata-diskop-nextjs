// src/services/trainer-tasks.service.ts
import { prisma } from '@/libs/prisma'

export type TrainerTaskCategory =
  | 'SESSION_ATTENDANCE'
  | 'ASSESSMENT'
  | 'CERTIFICATE'
  | 'POST_TRAINING'

export type TrainerTaskUrgency = 'URGENT' | 'UPCOMING' | 'NORMAL'

export interface TrainerTaskItem {
  id: string
  category: TrainerTaskCategory
  categoryLabel: string
  urgency: TrainerTaskUrgency
  urgencyLabel: string
  title: string
  description: string
  trainingId: string
  trainingCode: string
  trainingTitle: string
  batchLabel: string | null
  instructorRole: 'HEAD' | 'INSTRUCTOR'
  isLead: boolean
  dueDate: string | null
  progressText: string
  progressPercent: number
  actionLabel: string
  actionHref: string
}

export class TrainerTasksService {
  static async getTasksByUserId(userId: string) {
    const trainerProfile = await prisma.trainerProfile.findUnique({
      where: { userId },
      select: {
        id: true,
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
            role: true,
            isLead: true,
            training: {
              select: {
                id: true,
                code: true,
                title: true,
                batchLabel: true,
                status: true,
                assessmentEnabled: true,
                certificateEnabled: true,
                passingScore: true,
                _count: {
                  select: {
                    participants: true
                  }
                },
                sessions: {
                  orderBy: {
                    sessionDate: 'asc'
                  },
                  select: {
                    id: true,
                    sessionNumber: true,
                    title: true,
                    sessionDate: true,
                    location: true,
                    status: true,
                    _count: {
                      select: {
                        attendances: true
                      }
                    }
                  }
                },
                assessments: {
                  select: {
                    id: true,
                    status: true,
                    isPassed: true,
                    gradedAt: true
                  }
                },
                certificates: {
                  select: {
                    id: true,
                    status: true
                  }
                },
                postTrainingSessions: {
                  where: {
                    status: 'OPEN'
                  },
                  select: {
                    id: true,
                    code: true,
                    title: true,
                    openedAt: true,
                    _count: {
                      select: {
                        responses: true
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

    const now = new Date()
    const endOfToday = new Date(now)
    endOfToday.setHours(23, 59, 59, 999)

    const tasks: TrainerTaskItem[] = []
    const courseOptions: Array<{ id: string; code: string; title: string }> = []

    for (const assignment of trainerProfile.trainingAssignments) {
      const { training, role, isLead } = assignment
      const isHead = role === 'HEAD' || isLead
      const participantCount = training._count.participants

      courseOptions.push({
        id: training.id,
        code: training.code,
        title: training.title
      })

      // 1. Tugas Sesi & Rekap Kehadiran
      for (const session of training.sessions) {
        if (session.status === 'CANCELLED') continue

        const sessionDate = new Date(session.sessionDate)
        const recordedCount = session._count.attendances
        const isPastOrToday = sessionDate <= endOfToday

        if (session.status === 'ONGOING') {
          const pct =
            participantCount > 0 ? Math.min(100, Math.round((recordedCount / participantCount) * 100)) : 0

          tasks.push({
            id: `session-ongoing-${session.id}`,
            category: 'SESSION_ATTENDANCE',
            categoryLabel: 'Sesi & Kehadiran',
            urgency: 'URGENT',
            urgencyLabel: 'Sedang Berjalan',
            title: `Sesi ${session.sessionNumber}: ${session.title}`,
            description:
              'Sesi sedang berlangsung. Pantau kehadiran peserta dan selesaikan sesi bila materi telah rampung.',
            trainingId: training.id,
            trainingCode: training.code,
            trainingTitle: training.title,
            batchLabel: training.batchLabel,
            instructorRole: role,
            isLead,
            dueDate: session.sessionDate.toISOString(),
            progressText: `${recordedCount}/${participantCount} kehadiran tercatat`,
            progressPercent: pct,
            actionLabel: 'Kelola Sesi & Absensi',
            actionHref: `/trainer/trainings/${training.id}/sessions`
          })
        } else if (isPastOrToday && (session.status === 'COMPLETED' || recordedCount < participantCount)) {
          const pct =
            participantCount > 0 ? Math.min(100, Math.round((recordedCount / participantCount) * 100)) : 100

          tasks.push({
            id: `attendance-${session.id}`,
            category: 'SESSION_ATTENDANCE',
            categoryLabel: 'Rekap Kehadiran',
            urgency: 'URGENT',
            urgencyLabel: 'Perlu Tindakan',
            title: `Rekap Absensi Sesi ${session.sessionNumber}: ${session.title}`,
            description:
              'Lengkapi atau verifikasi status kehadiran peserta pada sesi ini agar rekap kehadiran akurat.',
            trainingId: training.id,
            trainingCode: training.code,
            trainingTitle: training.title,
            batchLabel: training.batchLabel,
            instructorRole: role,
            isLead,
            dueDate: session.sessionDate.toISOString(),
            progressText: `${recordedCount}/${participantCount} peserta terabsensi`,
            progressPercent: pct,
            actionLabel: 'Isi Rekap Absensi',
            actionHref: `/trainer/trainings/${training.id}/sessions`
          })
        } else if (session.status === 'SCHEDULED' && sessionDate > endOfToday) {
          tasks.push({
            id: `session-upcoming-${session.id}`,
            category: 'SESSION_ATTENDANCE',
            categoryLabel: 'Persiapan Sesi',
            urgency: 'UPCOMING',
            urgencyLabel: 'Terjadwal',
            title: `Persiapan Sesi ${session.sessionNumber}: ${session.title}`,
            description: session.location
              ? `Lokasi/Ruang: ${session.location}. Siapkan materi dan daftar hadir peserta.`
              : 'Siapkan materi ajar dan kelengkapan sesi sebelum kelas dimulai.',
            trainingId: training.id,
            trainingCode: training.code,
            trainingTitle: training.title,
            batchLabel: training.batchLabel,
            instructorRole: role,
            isLead,
            dueDate: session.sessionDate.toISOString(),
            progressText: `${participantCount} peserta terdaftar`,
            progressPercent: 0,
            actionLabel: 'Lihat Jadwal Sesi',
            actionHref: `/trainer/trainings/${training.id}/sessions`
          })
        }
      }

      // 2. Tugas Penilaian Peserta
      if (training.assessmentEnabled && participantCount > 0) {
        const finalizedCount = training.assessments.filter(
          a => a.status !== 'DRAFT' || a.gradedAt !== null
        ).length

        if (finalizedCount < participantCount) {
          const pct = Math.round((finalizedCount / participantCount) * 100)

          tasks.push({
            id: `assessment-${training.id}`,
            category: 'ASSESSMENT',
            categoryLabel: 'Penilaian Peserta',
            urgency: training.status === 'COMPLETED' ? 'URGENT' : 'NORMAL',
            urgencyLabel: training.status === 'COMPLETED' ? 'Prioritas Kelas Selesai' : 'Dalam Proses',
            title: `Finalisasi Nilai Peserta (${training.code})`,
            description: `Standar kelulusan: ${training.passingScore}. Lengkapi nilai tugas, praktik, ujian, dan status kelulusan.`,
            trainingId: training.id,
            trainingCode: training.code,
            trainingTitle: training.title,
            batchLabel: training.batchLabel,
            instructorRole: role,
            isLead,
            dueDate: null,
            progressText: `${finalizedCount}/${participantCount} nilai difinalisasi`,
            progressPercent: pct,
            actionLabel: 'Input & Finalisasi Nilai',
            actionHref: `/trainer/trainings/${training.id}/assessments`
          })
        }
      }

      // 3. Tugas Penerbitan Sertifikat (untuk peserta lulus)
      if (training.certificateEnabled) {
        const passedCount = training.assessments.filter(a => a.isPassed).length
        const issuedCount = training.certificates.filter(c => c.status === 'ISSUED').length

        if (passedCount > issuedCount) {
          const pct = passedCount > 0 ? Math.round((issuedCount / passedCount) * 100) : 0

          tasks.push({
            id: `certificate-${training.id}`,
            category: 'CERTIFICATE',
            categoryLabel: 'Sertifikat Kelulusan',
            urgency: training.status === 'COMPLETED' ? 'URGENT' : 'NORMAL',
            urgencyLabel: 'Menunggu Penerbitan',
            title: `Penerbitan Sertifikat Peserta Lulus (${training.code})`,
            description:
              'Terdapat peserta yang telah dinyatakan lulus namun sertifikatnya belum diterbitkan.',
            trainingId: training.id,
            trainingCode: training.code,
            trainingTitle: training.title,
            batchLabel: training.batchLabel,
            instructorRole: role,
            isLead,
            dueDate: null,
            progressText: `${issuedCount}/${passedCount} sertifikat terbit`,
            progressPercent: pct,
            actionLabel: 'Kelola Sertifikat',
            actionHref: `/trainer/trainings/${training.id}/certificates`
          })
        }
      }

      // 4. Sesi Tindak Lanjut Pasca-Pelatihan yang Sedang Dibuka
      for (const postSession of training.postTrainingSessions) {
        const pct =
          participantCount > 0
            ? Math.min(100, Math.round((postSession._count.responses / participantCount) * 100))
            : 0

        tasks.push({
          id: `post-training-${postSession.id}`,
          category: 'POST_TRAINING',
          categoryLabel: 'Pasca-Pelatihan',
          urgency: 'NORMAL',
          urgencyLabel: 'Sesi Terbuka',
          title: `Monitoring Pasca-Pelatihan: ${postSession.title}`,
          description:
            postSession.description ||
            'Pantau pengisian status kerja/usaha dan kendala peserta pasca-pelatihan.',
          trainingId: training.id,
          trainingCode: training.code,
          trainingTitle: training.title,
          batchLabel: training.batchLabel,
          instructorRole: role,
          isLead,
          dueDate: postSession.openedAt ? postSession.openedAt.toISOString() : null,
          progressText: `${postSession._count.responses}/${participantCount} respons masuk`,
          progressPercent: pct,
          actionLabel: 'Pantau Pasca-Pelatihan',
          actionHref: `/trainer/trainings/${training.id}/post-training`
        })
      }
    }

    const urgencyWeight: Record<TrainerTaskUrgency, number> = {
      URGENT: 0,
      UPCOMING: 1,
      NORMAL: 2
    }

    tasks.sort((a, b) => {
      const diffUrgency = urgencyWeight[a.urgency] - urgencyWeight[b.urgency]
      if (diffUrgency !== 0) return diffUrgency

      if (a.dueDate && b.dueDate) {
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
      }
      if (a.dueDate) return -1
      if (b.dueDate) return 1

      return a.trainingTitle.localeCompare(b.trainingTitle)
    })

    const summary = {
      totalTasks: tasks.length,
      urgentTasks: tasks.filter(t => t.urgency === 'URGENT').length,
      attendanceTasks: tasks.filter(t => t.category === 'SESSION_ATTENDANCE').length,
      assessmentTasks: tasks.filter(t => t.category === 'ASSESSMENT').length,
      certificateTasks: tasks.filter(t => t.category === 'CERTIFICATE').length,
      postTrainingTasks: tasks.filter(t => t.category === 'POST_TRAINING').length
    }

    return {
      success: true as const,
      statusCode: 200,
      data: {
        summary,
        courses: courseOptions,
        tasks
      }
    }
  }
}
