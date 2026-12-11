import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'

import {
  AttendanceCheckInMethod,
  AuditAction,
  ParticipantAttendanceStatus,
  RegistrationStatus,
  SessionAttendanceStatus
} from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'
import { FaceBiometricService } from '@/services/participant/faceBiometric.service'
import { NotificationService } from '@/services/notification.service'

export type AttendedParticipantItemDTO = {
  id: string
  participantId: string
  userId: string
  fullName: string
  avatarUrl: string | null
  status: SessionAttendanceStatus | string
  method: AttendanceCheckInMethod | string | null
  checkInAt: string | null
}

export type ActiveAttendanceSessionDTO = {
  id: string
  sessionNumber: number
  title: string
  sessionDate: string
  location: string | null
  status: string
  attendanceOpenedAt: string
  attendanceClosedAt: string | null
  attendanceDurationMin: number | null
  expiresAt: string | null
  isAttendanceWindowOpen: boolean
}

export type ParticipantAttendancePageDTO = {
  training: {
    id: string
    code: string
    title: string
    batchLabel: string | null
  }
  participant: {
    participantId: string
    totalSessions: number
    attendedSessions: number
    progressPercent: number
  }
  faceBiometricRegistered: boolean
  activeSession: ActiveAttendanceSessionDTO | null
  myAttendance: {
    status: SessionAttendanceStatus | string
    method: AttendanceCheckInMethod | string | null
    checkInAt: string | null
    notes: string | null
  } | null
  attendedParticipants: AttendedParticipantItemDTO[]
  recentSessions: {
    id: string
    sessionNumber: number
    title: string
    sessionDate: string
    status: string
    myStatus: SessionAttendanceStatus | string | null
    checkInAt: string | null
  }[]
}

function evaluateSessionWindow(session: {
  attendanceOpenedAt: Date | null
  attendanceClosedAt: Date | null
  attendanceDurationMin: number | null
}) {
  if (!session.attendanceOpenedAt || session.attendanceClosedAt) {
    return { isOpen: false, expiresAt: null as Date | null }
  }

  const expiresAt =
    session.attendanceDurationMin && session.attendanceDurationMin > 0
      ? new Date(session.attendanceOpenedAt.getTime() + session.attendanceDurationMin * 60_000)
      : null

  const now = new Date()
  const isOpen = expiresAt ? now <= expiresAt : true

  return { isOpen, expiresAt }
}

export const ParticipantAttendanceService = {
  async getAttendanceState(userId: string, trainingId: string) {
    const cleanTrainingId = trainingId.trim()
    if (!cleanTrainingId) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'ID pelatihan tidak valid.',
        data: undefined
      }
    }

    const training = await prisma.training.findFirst({
      where: {
        id: cleanTrainingId,
        deletedAt: null
      },
      include: {
        sessions: {
          orderBy: { sessionNumber: 'asc' },
          select: {
            id: true,
            sessionNumber: true,
            title: true,
            sessionDate: true,
            location: true,
            status: true,
            attendanceOpenedAt: true,
            attendanceClosedAt: true,
            attendanceDurationMin: true
          }
        }
      }
    })

    if (!training) {
      return {
        success: false as const,
        statusCode: 404,
        message: 'Pelatihan tidak ditemukan.',
        data: undefined
      }
    }

    const [participant, registration] = await Promise.all([
      prisma.trainingParticipant.findUnique({
        where: {
          trainingId_userId: {
            trainingId: training.id,
            userId
          }
        },
        include: {
          sessionAttendances: true
        }
      }),
      prisma.trainingRegistration.findUnique({
        where: {
          trainingId_userId: {
            trainingId: training.id,
            userId
          }
        }
      })
    ])

    const isRejectedOrCancelled =
      registration?.registrationStatus === RegistrationStatus.REJECTED ||
      registration?.registrationStatus === RegistrationStatus.CANCELLED ||
      participant?.attendanceStatus === ParticipantAttendanceStatus.CANCELLED

    const hasAccess =
      Boolean(participant) &&
      !isRejectedOrCancelled &&
      (!registration || registration.registrationStatus === RegistrationStatus.APPROVED)

    if (!participant || !hasAccess) {
      return {
        success: false as const,
        statusCode: 403,
        message: 'Kamu belum memiliki akses absensi untuk pelatihan ini.',
        data: undefined
      }
    }

    // Cari sesi yang sedang dibuka absensinya oleh pelatih
    const openSessionRaw =
      training.sessions.find(s => evaluateSessionWindow(s).isOpen) ??
      training.sessions.find(s => s.status === 'ONGOING' && s.attendanceOpenedAt && !s.attendanceClosedAt) ??
      null

    let activeSession: ActiveAttendanceSessionDTO | null = null
    let attendedParticipants: AttendedParticipantItemDTO[] = []

    if (openSessionRaw && openSessionRaw.attendanceOpenedAt) {
      const win = evaluateSessionWindow(openSessionRaw)

      activeSession = {
        id: openSessionRaw.id,
        sessionNumber: openSessionRaw.sessionNumber,
        title: openSessionRaw.title,
        sessionDate: openSessionRaw.sessionDate.toISOString(),
        location: openSessionRaw.location,
        status: openSessionRaw.status,
        attendanceOpenedAt: openSessionRaw.attendanceOpenedAt.toISOString(),
        attendanceClosedAt: openSessionRaw.attendanceClosedAt
          ? openSessionRaw.attendanceClosedAt.toISOString()
          : null,
        attendanceDurationMin: openSessionRaw.attendanceDurationMin,
        expiresAt: win.expiresAt ? win.expiresAt.toISOString() : null,
        isAttendanceWindowOpen: win.isOpen
      }

      const rows = await prisma.sessionAttendance.findMany({
        where: {
          sessionId: openSessionRaw.id,
          status: {
            in: [
              SessionAttendanceStatus.PRESENT,
              SessionAttendanceStatus.LATE,
              SessionAttendanceStatus.EXCUSED
            ]
          }
        },
        orderBy: [{ checkInAt: 'asc' }, { createdAt: 'asc' }],
        include: {
          participant: {
            include: {
              user: {
                select: {
                  id: true,
                  fullName: true,
                  profile: {
                    select: { avatarUrl: true }
                  }
                }
              }
            }
          }
        }
      })

      attendedParticipants = rows.map(r => ({
        id: r.id,
        participantId: r.participantId,
        userId: r.participant.user.id,
        fullName: r.participant.user.fullName,
        avatarUrl: r.participant.user.profile?.avatarUrl ?? null,
        status: r.status,
        method: r.method,
        checkInAt: r.checkInAt ? r.checkInAt.toISOString() : r.createdAt.toISOString()
      }))
    }

    const myAttMap = new Map(participant.sessionAttendances.map(a => [a.sessionId, a]))
    const myActiveAtt = activeSession ? myAttMap.get(activeSession.id) ?? null : null

    const totalSessions = training.sessions.length
    const attendedSessions = training.sessions.filter(s => {
      const att = myAttMap.get(s.id)
      return (
        att?.status === SessionAttendanceStatus.PRESENT ||
        att?.status === SessionAttendanceStatus.LATE
      )
    }).length

    const progressPercent =
      totalSessions > 0 ? Math.min(100, Math.round((attendedSessions / totalSessions) * 100)) : 0

    const faceRecord = await prisma.userFaceBiometric.findUnique({
      where: { userId },
      select: { isActive: true, sampleCount: true }
    })

    const data: ParticipantAttendancePageDTO = {
      training: {
        id: training.id,
        code: training.code,
        title: training.title,
        batchLabel: training.batchLabel
      },
      participant: {
        participantId: participant.id,
        totalSessions,
        attendedSessions,
        progressPercent
      },
      faceBiometricRegistered: Boolean(faceRecord?.isActive && (faceRecord?.sampleCount ?? 0) > 0),
      activeSession,
      myAttendance: myActiveAtt
        ? {
          status: myActiveAtt.status,
          method: myActiveAtt.method,
          checkInAt: myActiveAtt.checkInAt ? myActiveAtt.checkInAt.toISOString() : null,
          notes: myActiveAtt.notes
        }
        : null,
      attendedParticipants,
      recentSessions: training.sessions.map(s => {
        const att = myAttMap.get(s.id)

        return {
          id: s.id,
          sessionNumber: s.sessionNumber,
          title: s.title,
          sessionDate: s.sessionDate.toISOString(),
          status: s.status,
          myStatus: att?.status ?? null,
          checkInAt: att?.checkInAt ? att.checkInAt.toISOString() : null
        }
      })
    }

    return {
      success: true as const,
      statusCode: 200,
      message: 'Status absensi berhasil dimuat.',
      data
    }
  },

  async checkInByCode(userId: string, trainingId: string, rawCode: string) {
    const cleanTrainingId = trainingId.trim()
    const code = rawCode.trim().toUpperCase()

    if (!cleanTrainingId || !code) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Kode absensi wajib diisi.',
        data: undefined
      }
    }

    const session = await prisma.trainingSession.findFirst({
      where: {
        trainingId: cleanTrainingId,
        attendanceCode: code
      },
      include: {
        training: {
          select: { id: true, title: true, code: true, deletedAt: true }
        }
      }
    })

    if (!session || session.training.deletedAt) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Kode absensi tidak valid atau tidak cocok dengan sesi pelatihan ini.',
        data: undefined
      }
    }

    const win = evaluateSessionWindow(session)
    if (!win.isOpen) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Sesi absensi belum dibuka atau sudah ditutup oleh pelatih.',
        data: undefined
      }
    }

    return this._recordVerifiedAttendance({
      userId,
      session,
      method: AttendanceCheckInMethod.QR_CODE,
      notes: `Check-in via kode (${code})`,
      actionName: 'PARTICIPANT_SESSION_CHECKIN_CODE'
    })
  },

  async checkInByFace(
    userId: string,
    trainingId: string,
    probeDescriptors: unknown,
    fallbackImageBase64?: string | null
  ) {
    const cleanTrainingId = trainingId.trim()
    if (!cleanTrainingId) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'ID pelatihan tidak valid.',
        data: undefined
      }
    }

    const sessions = await prisma.trainingSession.findMany({
      where: {
        trainingId: cleanTrainingId,
        attendanceOpenedAt: { not: null },
        attendanceClosedAt: null
      },
      orderBy: { sessionNumber: 'desc' },
      include: {
        training: {
          select: { id: true, title: true, code: true, deletedAt: true }
        }
      }
    })

    const openSession = sessions.find(s => !s.training.deletedAt && evaluateSessionWindow(s).isOpen)
    if (!openSession) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Belum ada sesi absensi yang sedang dibuka oleh pelatih saat ini.',
        data: undefined
      }
    }

    const hasDescriptors = Array.isArray(probeDescriptors) && probeDescriptors.length > 0

    if (hasDescriptors) {
      const matchResult = await FaceBiometricService.verifyAndMatchForUser(userId, probeDescriptors)
      if (!matchResult.success) {
        return {
          success: false as const,
          statusCode: matchResult.statusCode,
          message: matchResult.message,
          data: undefined
        }
      }

      const recorded = await this._recordVerifiedAttendance({
        userId,
        session: openSession,
        method: AttendanceCheckInMethod.FACE_RECOGNITION,
        notes: `Check-in via Face Recognition (kecocokan ${matchResult.data.confidence}%, jarak ${matchResult.data.distance})`,
        actionName: 'PARTICIPANT_SESSION_CHECKIN_FACE',
        extraMeta: {
          verificationMode: 'FACE_DESCRIPTOR_128D',
          confidence: matchResult.data.confidence,
          distance: matchResult.data.distance
        }
      })

      if (!recorded.success) {
        return recorded
      }

      return {
        ...recorded,
        data: {
          ...recorded.data,
          verificationMode: 'FACE_DESCRIPTOR_128D',
          confidence: matchResult.data.confidence,
          distance: matchResult.data.distance
        }
      }
    }

    // Mode fallback mobile: simpan bukti swafoto bila client React Native belum mengekstrak vektor 128-d
    const rawPhoto = typeof fallbackImageBase64 === 'string' ? fallbackImageBase64.trim() : ''
    if (!rawPhoto) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Sampel vektor wajah atau foto verifikasi kamera wajib dikirimkan.',
        data: undefined
      }
    }

    const biometric = await prisma.userFaceBiometric.findUnique({
      where: { userId },
      select: { isActive: true }
    })

    if (!biometric || !biometric.isActive) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Kamu belum mendaftarkan data wajah (Face ID) di profil.',
        data: undefined
      }
    }

    const dataUriMatch = rawPhoto.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=\s]+)$/i)
    const ext = dataUriMatch ? (dataUriMatch[1].toLowerCase() === 'jpg' ? 'jpeg' : dataUriMatch[1].toLowerCase()) : 'jpeg'
    const base64Payload = (dataUriMatch ? dataUriMatch[2] : rawPhoto).replace(/\s/g, '')
    const buffer = Buffer.from(base64Payload, 'base64')

    if (!buffer || buffer.byteLength < 1024 || buffer.byteLength > 6 * 1024 * 1024) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Ukuran foto verifikasi wajah tidak valid (minimal 1 KB, maksimal 6 MB).',
        data: undefined
      }
    }

    const uploadDir = path.resolve(process.cwd(), 'public', 'uploads', 'attendance-selfies')
    await fs.mkdir(uploadDir, { recursive: true })
    const fileName = `${userId}-${openSession.id}-${crypto.randomUUID().slice(0, 8)}.${ext}`
    await fs.writeFile(path.join(uploadDir, fileName), buffer)
    const selfieUrl = `/uploads/attendance-selfies/${fileName}`

    const recorded = await this._recordVerifiedAttendance({
      userId,
      session: openSession,
      method: AttendanceCheckInMethod.FACE_RECOGNITION,
      notes: `Check-in swafoto mobile (${selfieUrl})`,
      actionName: 'PARTICIPANT_SESSION_CHECKIN_FACE',
      extraMeta: {
        verificationMode: 'MOBILE_SELFIE_PROOF',
        selfieUrl
      }
    })

    if (!recorded.success) {
      return recorded
    }

    return {
      ...recorded,
      data: {
        ...recorded.data,
        verificationMode: 'MOBILE_SELFIE_PROOF',
        selfieUrl
      }
    }
  },

  async _recordVerifiedAttendance(params: {
    userId: string
    session: {
      id: string
      trainingId: string
      sessionNumber: number
      title: string
      training: { id: string; title: string; code: string }
    }
    method: AttendanceCheckInMethod
    notes: string
    actionName: string
    extraMeta?: Record<string, unknown>
  }) {
    const { userId, session, method, notes, actionName, extraMeta } = params

    const [participant, registration, user] = await Promise.all([
      prisma.trainingParticipant.findUnique({
        where: {
          trainingId_userId: {
            trainingId: session.trainingId,
            userId
          }
        }
      }),
      prisma.trainingRegistration.findUnique({
        where: {
          trainingId_userId: {
            trainingId: session.trainingId,
            userId
          }
        }
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { fullName: true, username: true, email: true }
      })
    ])

    const isRejectedOrCancelled =
      registration?.registrationStatus === RegistrationStatus.REJECTED ||
      registration?.registrationStatus === RegistrationStatus.CANCELLED ||
      participant?.attendanceStatus === ParticipantAttendanceStatus.CANCELLED

    if (!participant || isRejectedOrCancelled) {
      return {
        success: false as const,
        statusCode: 403,
        message: 'Kamu tidak terdaftar aktif sebagai peserta pada pelatihan ini.',
        data: undefined
      }
    }

    const now = new Date()
    const actorName = user?.fullName || user?.username || user?.email || userId

    const saved = await prisma.$transaction(async tx => {
      const attendance = await tx.sessionAttendance.upsert({
        where: {
          sessionId_participantId: {
            sessionId: session.id,
            participantId: participant.id
          }
        },
        create: {
          sessionId: session.id,
          participantId: participant.id,
          status: SessionAttendanceStatus.PRESENT,
          method,
          checkInAt: now,
          notes,
          recordedById: userId
        },
        update: {
          status: SessionAttendanceStatus.PRESENT,
          method,
          checkInAt: now,
          notes,
          recordedById: userId
        }
      })

      if (participant.attendanceStatus === ParticipantAttendanceStatus.REGISTERED) {
        await tx.trainingParticipant.update({
          where: { id: participant.id },
          data: { attendanceStatus: ParticipantAttendanceStatus.ATTENDED }
        })
      }

      await tx.activityLog.create({
        data: {
          userId,
          actorName,
          activity: 'Absensi Sesi Pelatihan',
          action: actionName,
          auditAction: AuditAction.CREATE,
          module: 'participant_attendance',
          description: `Peserta ${actorName} melakukan absensi pada Sesi ${session.sessionNumber} (${session.title}).`,
          status: 'success',
          targetType: 'TrainingSession',
          targetId: session.id,
          targetName: session.title,
          metadata: {
            trainingId: session.trainingId,
            sessionNumber: session.sessionNumber,
            method,
            checkInAt: now.toISOString(),
            ...(extraMeta ?? {})
          }
        }
      })

      return attendance
    })

    void NotificationService.create({
      scope: 'USER',
      userId,
      category: 'ATTENDANCE',
      title: `Absensi Sesi ${session.sessionNumber} Tercatat`,
      subtitle: `Kehadiran kamu pada "${session.training.title}" berhasil dikonfirmasi (${method === AttendanceCheckInMethod.FACE_RECOGNITION ? 'Face Recognition' : 'Kode/QR'}).`,
      href: `/participant/trainings/${session.trainingId}/learning/attendance`,
      avatarIcon:
        method === AttendanceCheckInMethod.FACE_RECOGNITION
          ? 'tabler-face-id'
          : 'tabler-circle-check',
      avatarColor: 'success'
    })

    return {
      success: true as const,
      statusCode: 200,
      message: `Absensi Sesi ${session.sessionNumber} berhasil tercatat.`,
      data: {
        attendanceId: saved.id,
        status: saved.status,
        method: saved.method,
        checkInAt: saved.checkInAt ? saved.checkInAt.toISOString() : now.toISOString()
      }
    }
  }
}
