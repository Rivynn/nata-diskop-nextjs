import type { AttendanceCheckInMethod } from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'
import { ActivityLogService } from '@/services/activity-log.service'
import { NotificationService } from '@/services/notification.service'

export interface TrainerSessionAttendanceRow {
  participantId: string
  userId: string
  fullName: string
  email: string | null
  avatarUrl: string | null
  participantCode: string | null
  institution: string | null
  attendanceId: string | null
  status: 'UNRECORDED' | 'PRESENT' | 'LATE' | 'EXCUSED' | 'ABSENT'
  method: AttendanceCheckInMethod | null
  methodLabel: string | null
  recordedByName: string | null
  checkInAt: string | null
  notes: string | null
}

export interface TrainerTrainingSessionItem {
  id: string
  sessionNumber: number
  title: string
  description: string | null
  sessionDate: string
  location: string | null
  status: 'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED'
  attendanceCode: string | null
  attendanceOpenedAt: string | null
  attendanceDurationMin: number | null
  attendanceClosedAt: string | null
  materialsCount: number
  counts: {
    present: number
    late: number
    excused: number
    absent: number
    unrecorded: number
    total: number
  }
  attendances: TrainerSessionAttendanceRow[]
}

export interface TrainerTrainingSessionsPayload {
  training: {
    id: string
    code: string
    title: string
    batchLabel: string | null
    status: 'DRAFT' | 'OPEN' | 'ONGOING' | 'COMPLETED' | 'CANCELLED'
  }
  myRole: 'HEAD' | 'INSTRUCTOR'
  isLead: boolean
  sessions: TrainerTrainingSessionItem[]
}

export type OpenAttendanceInputConfig = {
  openedAt?: string
  durationMinutes?: number | null
  attendanceCode?: string
}

const generateAutoCode = (sessionNumber: number) => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let randomPart = ''
  for (let i = 0; i < 6; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length))
  }

  return `S${sessionNumber}-${randomPart}`
}

const formatMethodLabel = (
  method: AttendanceCheckInMethod | null,
  recordedByName: string | null
) => {
  if (method === 'FACE_RECOGNITION') return 'Face Recognition'
  if (method === 'QR_CODE') return 'Scan QR / Kode'
  if (method === 'SELF_CHECKIN') return 'Mandiri Peserta'
  if (method === 'MANUAL_TRAINER') {
    return recordedByName ? `Pelatih: ${recordedByName}` : 'Manual Pelatih'
  }

  return recordedByName ? `Pelatih: ${recordedByName}` : 'Tercatat'
}

export class TrainerTrainingSessionsService {
  private static async verifyTrainerAccess(userId: string, trainingId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, fullName: true }
    })

    if (!user) {
      return {
        ok: false as const,
        statusCode: 401,
        message: 'Sesi pengguna tidak ditemukan.'
      }
    }

    const trainerProfile = await prisma.trainerProfile.findUnique({
      where: { userId },
      select: { id: true }
    })

    if (!trainerProfile) {
      return {
        ok: false as const,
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
      select: { role: true, isLead: true }
    })

    if (!assignment) {
      return {
        ok: false as const,
        statusCode: 403,
        message: 'Anda tidak terdaftar sebagai pengajar pada kelas pelatihan ini.'
      }
    }

    const training = await prisma.training.findFirst({
      where: { id: trainingId, deletedAt: null },
      select: {
        id: true,
        code: true,
        title: true,
        batchLabel: true,
        status: true
      }
    })

    if (!training) {
      return {
        ok: false as const,
        statusCode: 404,
        message: 'Kelas pelatihan tidak ditemukan.'
      }
    }

    return {
      ok: true as const,
      user,
      trainerProfileId: trainerProfile.id,
      assignment,
      training
    }
  }

  static async getSessionsByUserAndTrainingId(userId: string, trainingId: string) {
    const access = await this.verifyTrainerAccess(userId, trainingId)
    if (!access.ok) {
      return { success: false as const, statusCode: access.statusCode, message: access.message }
    }

    const [sessions, participants] = await Promise.all([
      prisma.trainingSession.findMany({
        where: { trainingId },
        orderBy: { sessionNumber: 'asc' },
        select: {
          id: true,
          sessionNumber: true,
          title: true,
          description: true,
          sessionDate: true,
          location: true,
          status: true,
          attendanceCode: true,
          attendanceOpenedAt: true,
          attendanceDurationMin: true,
          attendanceClosedAt: true,
          _count: {
            select: { materials: true }
          },
          attendances: {
            select: {
              id: true,
              participantId: true,
              status: true,
              method: true,
              checkInAt: true,
              notes: true,
              recordedBy: {
                select: { fullName: true }
              }
            }
          }
        }
      }),
      prisma.trainingParticipant.findMany({
        where: {
          trainingId,
          attendanceStatus: { not: 'CANCELLED' }
        },
        orderBy: { joinedAt: 'asc' },
        select: {
          id: true,
          userId: true,
          user: {
            select: {
              fullName: true,
              email: true,
              profile: {
                select: { avatarUrl: true }
              },
              participantProfile: {
                select: {
                  participantCode: true,
                  institution: true
                }
              }
            }
          }
        }
      })
    ])

    const formattedSessions: TrainerTrainingSessionItem[] = sessions.map(session => {
      const attendanceMap = new Map(session.attendances.map(a => [a.participantId, a]))

      const rows: TrainerSessionAttendanceRow[] = participants.map(p => {
        const att = attendanceMap.get(p.id)
        const status: 'UNRECORDED' | 'PRESENT' | 'LATE' | 'EXCUSED' | 'ABSENT' =
          att?.status ?? 'UNRECORDED'
        const recordedByName = att?.recordedBy?.fullName ?? null
        const method = att?.method ?? null

        return {
          participantId: p.id,
          userId: p.userId,
          fullName: p.user.fullName,
          email: p.user.email ?? null,
          avatarUrl: p.user.profile?.avatarUrl ?? null,
          participantCode: p.user.participantProfile?.participantCode ?? null,
          institution: p.user.participantProfile?.institution ?? null,
          attendanceId: att?.id ?? null,
          status,
          method,
          methodLabel: att ? formatMethodLabel(method, recordedByName) : null,
          recordedByName,
          checkInAt: att?.checkInAt ? att.checkInAt.toISOString() : null,
          notes: att?.notes ?? null
        }
      })

      const present = rows.filter(r => r.status === 'PRESENT').length
      const late = rows.filter(r => r.status === 'LATE').length
      const excused = rows.filter(r => r.status === 'EXCUSED').length
      const absent = rows.filter(r => r.status === 'ABSENT').length
      const unrecorded = rows.filter(r => r.status === 'UNRECORDED').length

      return {
        id: session.id,
        sessionNumber: session.sessionNumber,
        title: session.title,
        description: session.description,
        sessionDate: session.sessionDate.toISOString(),
        location: session.location,
        status: session.status,
        attendanceCode: session.attendanceCode ?? null,
        attendanceOpenedAt: session.attendanceOpenedAt
          ? session.attendanceOpenedAt.toISOString()
          : null,
        attendanceDurationMin: session.attendanceDurationMin ?? null,
        attendanceClosedAt: session.attendanceClosedAt
          ? session.attendanceClosedAt.toISOString()
          : null,
        materialsCount: session._count.materials,
        counts: {
          present,
          late,
          excused,
          absent,
          unrecorded,
          total: rows.length
        },
        attendances: rows
      }
    })

    const payload: TrainerTrainingSessionsPayload = {
      training: access.training,
      myRole: access.assignment.role,
      isLead: access.assignment.isLead,
      sessions: formattedSessions
    }

    return {
      success: true as const,
      statusCode: 200,
      data: payload
    }
  }

  static async createSession(
    userId: string,
    trainingId: string,
    input: {
      title: string
      description?: string | null
      sessionDate: string
      location?: string | null
    }
  ) {
    const access = await this.verifyTrainerAccess(userId, trainingId)
    if (!access.ok) {
      return { success: false as const, statusCode: access.statusCode, message: access.message }
    }

    const title = input.title.trim()
    if (!title) {
      return { success: false as const, statusCode: 400, message: 'Judul sesi wajib diisi.' }
    }

    const parsedDate = new Date(input.sessionDate)
    if (Number.isNaN(parsedDate.getTime())) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Tanggal dan waktu sesi tidak valid.'
      }
    }

    const lastSession = await prisma.trainingSession.findFirst({
      where: { trainingId },
      orderBy: { sessionNumber: 'desc' },
      select: { sessionNumber: true }
    })

    const nextNumber = (lastSession?.sessionNumber ?? 0) + 1

    const created = await prisma.$transaction(async tx => {
      const session = await tx.trainingSession.create({
        data: {
          trainingId,
          sessionNumber: nextNumber,
          title,
          description: input.description?.trim() || null,
          sessionDate: parsedDate,
          location: input.location?.trim() || null,
          status: 'SCHEDULED'
        }
      })

      await tx.trainingHistory.create({
        data: {
          trainingId,
          action: 'SESSION_CREATED',
          newValue: {
            sessionId: session.id,
            sessionNumber: session.sessionNumber,
            title: session.title,
            sessionDate: session.sessionDate.toISOString(),
            location: session.location
          },
          description: `Pelatih menambahkan Sesi ke-${session.sessionNumber}: "${session.title}".`,
          changedById: access.user.id,
          changedByName: access.user.fullName
        }
      })

      return session
    })

    return {
      success: true as const,
      statusCode: 201,
      message: 'Sesi pertemuan baru berhasil ditambahkan.',
      data: { id: created.id }
    }
  }

  static async updateSession(
    userId: string,
    trainingId: string,
    sessionId: string,
    input: {
      title: string
      description?: string | null
      sessionDate: string
      location?: string | null
      status?: 'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED'
      notes: string
    }
  ) {
    const access = await this.verifyTrainerAccess(userId, trainingId)
    if (!access.ok) {
      return { success: false as const, statusCode: access.statusCode, message: access.message }
    }

    const changeNote = input.notes?.trim()
    if (!changeNote) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Catatan perubahan wajib diisi saat mengedit sesi.'
      }
    }

    const title = input.title.trim()
    if (!title) {
      return { success: false as const, statusCode: 400, message: 'Judul sesi wajib diisi.' }
    }

    const parsedDate = new Date(input.sessionDate)
    if (Number.isNaN(parsedDate.getTime())) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Tanggal dan waktu sesi tidak valid.'
      }
    }

    const existing = await prisma.trainingSession.findFirst({
      where: { id: sessionId, trainingId }
    })

    if (!existing) {
      return { success: false as const, statusCode: 404, message: 'Sesi tidak ditemukan.' }
    }

    await prisma.$transaction(async tx => {
      const updated = await tx.trainingSession.update({
        where: { id: sessionId },
        data: {
          title,
          description: input.description?.trim() || null,
          sessionDate: parsedDate,
          location: input.location?.trim() || null,
          ...(input.status ? { status: input.status } : {})
        }
      })

      await tx.trainingHistory.create({
        data: {
          trainingId,
          action: 'SESSION_UPDATED',
          previousValue: {
            title: existing.title,
            description: existing.description,
            sessionDate: existing.sessionDate.toISOString(),
            location: existing.location,
            status: existing.status
          },
          newValue: {
            title: updated.title,
            description: updated.description,
            sessionDate: updated.sessionDate.toISOString(),
            location: updated.location,
            status: updated.status
          },
          description: `Pelatih mengubah Sesi ke-${updated.sessionNumber} ("${updated.title}").`,
          notes: changeNote,
          changedById: access.user.id,
          changedByName: access.user.fullName
        }
      })
    })

    return {
      success: true as const,
      statusCode: 200,
      message: 'Perubahan sesi berhasil disimpan.'
    }
  }

  static async updateSessionStatus(
    userId: string,
    trainingId: string,
    sessionId: string,
    status: 'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED',
    attendanceConfig?: OpenAttendanceInputConfig
  ) {
    const access = await this.verifyTrainerAccess(userId, trainingId)
    if (!access.ok) {
      return { success: false as const, statusCode: access.statusCode, message: access.message }
    }

    const existing = await prisma.trainingSession.findFirst({
      where: { id: sessionId, trainingId }
    })

    if (!existing) {
      return { success: false as const, statusCode: 404, message: 'Sesi tidak ditemukan.' }
    }

    const now = new Date()

    const parsedOpenedAt = attendanceConfig?.openedAt
      ? new Date(attendanceConfig.openedAt)
      : now
    const openedAtDate = Number.isNaN(parsedOpenedAt.getTime()) ? now : parsedOpenedAt

    const durationMin =
      attendanceConfig?.durationMinutes !== undefined
        ? attendanceConfig.durationMinutes
        : (existing.attendanceDurationMin ?? 30)

    const attendanceCode =
      (attendanceConfig?.attendanceCode?.trim().toUpperCase() ||
        existing.attendanceCode ||
        generateAutoCode(existing.sessionNumber))

    await prisma.$transaction(async tx => {
      await tx.trainingSession.update({
        where: { id: sessionId },
        data: {
          status,
          ...(status === 'ONGOING'
            ? {
              attendanceCode,
              attendanceOpenedAt: openedAtDate,
              attendanceDurationMin: durationMin,
              attendanceClosedAt: null,
              attendanceOpenedById: access.user.id
            }
            : {}),
          ...(status === 'COMPLETED'
            ? {
              attendanceClosedAt: now
            }
            : {})
        }
      })

      if (status === 'ONGOING' && access.training.status === 'OPEN') {
        await tx.training.update({
          where: { id: trainingId },
          data: { status: 'ONGOING' }
        })
      }

      await tx.trainingHistory.create({
        data: {
          trainingId,
          action: 'SESSION_UPDATED',
          previousValue: { status: existing.status },
          newValue: {
            status,
            ...(status === 'ONGOING'
              ? {
                attendanceCode,
                attendanceOpenedAt: openedAtDate.toISOString(),
                attendanceDurationMin: durationMin
              }
              : {})
          },
          description:
            status === 'ONGOING'
              ? `Pelatih membuka sesi absensi langsung untuk Sesi ke-${existing.sessionNumber} ("${existing.title}") dengan kode ${attendanceCode}.`
              : `Pelatih mengubah status Sesi ke-${existing.sessionNumber} ("${existing.title}") menjadi ${status}.`,
          changedById: access.user.id,
          changedByName: access.user.fullName
        }
      })
    })

    return {
      success: true as const,
      statusCode: 200,
      message:
        status === 'ONGOING'
          ? `Sesi absensi langsung telah dibuka (Kode: ${attendanceCode}).`
          : 'Status sesi berhasil diperbarui.',
      data: {
        attendanceCode: status === 'ONGOING' ? attendanceCode : existing.attendanceCode,
        attendanceOpenedAt:
          status === 'ONGOING' ? openedAtDate.toISOString() : existing.attendanceOpenedAt?.toISOString() ?? null,
        attendanceDurationMin: status === 'ONGOING' ? durationMin : existing.attendanceDurationMin
      }
    }
  }

  static async upsertAttendance(
    userId: string,
    trainingId: string,
    sessionId: string,
    input: {
      participantId: string
      status: 'PRESENT' | 'LATE' | 'EXCUSED' | 'ABSENT'
      method?: AttendanceCheckInMethod
      notes?: string | null
    }
  ) {
    const access = await this.verifyTrainerAccess(userId, trainingId)
    if (!access.ok) {
      return { success: false as const, statusCode: access.statusCode, message: access.message }
    }

    const session = await prisma.trainingSession.findFirst({
      where: { id: sessionId, trainingId },
      select: { id: true, sessionNumber: true, title: true, status: true }
    })

    if (!session) {
      return { success: false as const, statusCode: 404, message: 'Sesi tidak ditemukan.' }
    }

    if (session.status !== 'ONGOING') {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Sesi absensi belum dibuka atau sudah ditutup.'
      }
    }

    const participant = await prisma.trainingParticipant.findFirst({
      where: { id: input.participantId, trainingId },
      select: {
        id: true,
        user: { select: { fullName: true } }
      }
    })

    if (!participant) {
      return {
        success: false as const,
        statusCode: 404,
        message: 'Peserta tidak ditemukan pada kelas ini.'
      }
    }

    const now = new Date()
    const isPresentOrLate = input.status === 'PRESENT' || input.status === 'LATE'
    const checkInMethod: AttendanceCheckInMethod = input.method ?? 'MANUAL_TRAINER'

    await prisma.$transaction(async tx => {
      await tx.sessionAttendance.upsert({
        where: {
          sessionId_participantId: {
            sessionId,
            participantId: input.participantId
          }
        },
        update: {
          status: input.status,
          method: checkInMethod,
          checkInAt: isPresentOrLate ? now : null,
          notes: input.notes !== undefined ? input.notes?.trim() || null : undefined,
          recordedById: access.user.id
        },
        create: {
          sessionId,
          participantId: input.participantId,
          status: input.status,
          method: checkInMethod,
          checkInAt: isPresentOrLate ? now : null,
          notes: input.notes?.trim() || null,
          recordedById: access.user.id
        }
      })

      if (isPresentOrLate) {
        await tx.trainingParticipant.updateMany({
          where: {
            id: input.participantId,
            attendanceStatus: 'REGISTERED'
          },
          data: {
            attendanceStatus: 'ATTENDED'
          }
        })
      }

      await tx.trainingHistory.create({
        data: {
          trainingId,
          action: 'ATTENDANCE_RECORDED',
          newValue: {
            sessionId,
            participantId: input.participantId,
            status: input.status,
            method: checkInMethod
          },
          description: `Absensi ${participant.user.fullName} pada Sesi ke-${session.sessionNumber} diubah menjadi ${input.status}.`,
          notes: input.notes?.trim() || null,
          changedById: access.user.id,
          changedByName: access.user.fullName
        }
      })
    })

    return {
      success: true as const,
      statusCode: 200,
      message: `Kehadiran ${participant.user.fullName} berhasil diperbarui.`
    }
  }

  static async markAllPresent(userId: string, trainingId: string, sessionId: string) {
    const access = await this.verifyTrainerAccess(userId, trainingId)
    if (!access.ok) {
      return { success: false as const, statusCode: access.statusCode, message: access.message }
    }

    const session = await prisma.trainingSession.findFirst({
      where: { id: sessionId, trainingId },
      select: { id: true, sessionNumber: true, title: true, status: true }
    })

    if (!session) {
      return { success: false as const, statusCode: 404, message: 'Sesi tidak ditemukan.' }
    }

    if (session.status !== 'ONGOING') {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Sesi absensi belum dibuka atau sudah ditutup.'
      }
    }

    const participants = await prisma.trainingParticipant.findMany({
      where: {
        trainingId,
        attendanceStatus: { not: 'CANCELLED' }
      },
      select: { id: true }
    })

    const now = new Date()

    await prisma.$transaction(async tx => {
      for (const p of participants) {
        await tx.sessionAttendance.upsert({
          where: {
            sessionId_participantId: {
              sessionId,
              participantId: p.id
            }
          },
          update: {
            status: 'PRESENT',
            method: 'MANUAL_TRAINER',
            checkInAt: now,
            recordedById: access.user.id
          },
          create: {
            sessionId,
            participantId: p.id,
            status: 'PRESENT',
            method: 'MANUAL_TRAINER',
            checkInAt: now,
            recordedById: access.user.id
          }
        })
      }

      await tx.trainingParticipant.updateMany({
        where: {
          trainingId,
          attendanceStatus: 'REGISTERED'
        },
        data: {
          attendanceStatus: 'ATTENDED'
        }
      })

      await tx.trainingHistory.create({
        data: {
          trainingId,
          action: 'ATTENDANCE_RECORDED',
          newValue: {
            sessionId,
            status: 'PRESENT',
            method: 'MANUAL_TRAINER',
            totalParticipants: participants.length
          },
          description: `Pelatih menandai seluruh peserta (${participants.length}) hadir pada Sesi ke-${session.sessionNumber} ("${session.title}").`,
          changedById: access.user.id,
          changedByName: access.user.fullName
        }
      })
    })

    return {
      success: true as const,
      statusCode: 200,
      message: 'Seluruh peserta ditandai hadir pada sesi ini.'
    }
  }

  static async resetAttendance(
    userId: string,
    trainingId: string,
    sessionId: string,
    options?: {
      participantId?: string | null
      durationMinutes?: number | null
    }
  ) {
    const access = await this.verifyTrainerAccess(userId, trainingId)
    if (!access.ok) {
      return { success: false as const, statusCode: access.statusCode, message: access.message }
    }

    const session = await prisma.trainingSession.findFirst({
      where: { id: sessionId, trainingId }
    })

    if (!session) {
      return { success: false as const, statusCode: 404, message: 'Sesi tidak ditemukan.' }
    }

    const cleanParticipantId = options?.participantId?.trim() || null
    const now = new Date()

    if (cleanParticipantId) {
      const participant = await prisma.trainingParticipant.findFirst({
        where: { id: cleanParticipantId, trainingId },
        select: { id: true, user: { select: { fullName: true } } }
      })

      if (!participant) {
        return { success: false as const, statusCode: 404, message: 'Peserta tidak ditemukan.' }
      }

      await prisma.$transaction(async tx => {
        await tx.sessionAttendance.deleteMany({
          where: { sessionId, participantId: cleanParticipantId }
        })

        await tx.trainingHistory.create({
          data: {
            trainingId,
            action: 'ATTENDANCE_RECORDED',
            description: `Status absensi ${participant.user.fullName} pada Sesi ke-${session.sessionNumber} direset ke Belum Absen.`,
            changedById: access.user.id,
            changedByName: access.user.fullName
          }
        })
      })

      void ActivityLogService.record({
        userId: access.user.id,
        actorName: access.user.fullName,
        activity: 'Reset Absensi Peserta',
        action: 'update',
        module: 'TRAINER_ATTENDANCE',
        description: `Status absensi ${participant.user.fullName} pada Sesi ${session.sessionNumber} direset untuk absensi ulang.`,
        targetType: 'TrainingSession',
        targetId: session.id,
        targetName: session.title
      })

      return {
        success: true as const,
        statusCode: 200,
        message: `Absensi ${participant.user.fullName} berhasil direset ke Belum Absen.`
      }
    }

    const newCode = generateAutoCode(session.sessionNumber)
    const durationMin =
      options?.durationMinutes !== undefined
        ? options.durationMinutes
        : (session.attendanceDurationMin ?? 30)

    await prisma.$transaction(async tx => {
      await tx.sessionAttendance.deleteMany({
        where: { sessionId }
      })

      await tx.trainingSession.update({
        where: { id: sessionId },
        data: {
          status: 'ONGOING',
          attendanceCode: newCode,
          attendanceOpenedAt: now,
          attendanceClosedAt: null,
          attendanceDurationMin: durationMin,
          attendanceOpenedById: access.user.id
        }
      })

      await tx.trainingHistory.create({
        data: {
          trainingId,
          action: 'ATTENDANCE_RECORDED',
          newValue: {
            sessionId,
            action: 'RESET_ATTENDANCE',
            attendanceCode: newCode
          },
          description: `Pelatih mereset dan membuka absensi ulang untuk Sesi ke-${session.sessionNumber} ("${session.title}") dengan kode baru ${newCode}.`,
          changedById: access.user.id,
          changedByName: access.user.fullName
        }
      })
    })

    const participantUsers = await prisma.trainingParticipant.findMany({
      where: { trainingId, attendanceStatus: { not: 'CANCELLED' } },
      select: { userId: true }
    })

    void Promise.allSettled([
      ActivityLogService.record({
        userId: access.user.id,
        actorName: access.user.fullName,
        activity: 'Membuka Absensi Ulang Sesi',
        action: 'update',
        module: 'TRAINER_ATTENDANCE',
        description: `Pelatih membuka absensi ulang pada Sesi ke-${session.sessionNumber} ("${session.title}").`,
        targetType: 'TrainingSession',
        targetId: session.id,
        targetName: session.title
      }),
      participantUsers.length > 0
        ? NotificationService.create({
            scope: 'USERS',
            userIds: participantUsers.map(p => p.userId),
            category: 'ATTENDANCE',
            title: `Absensi Ulang Sesi ${session.sessionNumber} Dibuka`,
            subtitle: `Pelatih membuka ulang presensi untuk "${access.training.title}" (${session.title}). Silakan lakukan absensi via kode, QR, atau Face ID.`,
            href: `/participant/trainings/${trainingId}/learning/attendance`,
            avatarIcon: 'tabler-refresh',
            avatarColor: 'warning'
          })
        : Promise.resolve(null)
    ])

    return {
      success: true as const,
      statusCode: 200,
      message: `Absensi ulang berhasil dibuka dengan kode baru ${newCode}.`,
      data: {
        attendanceCode: newCode,
        attendanceOpenedAt: now.toISOString(),
        attendanceDurationMin: durationMin
      }
    }
  }
}
