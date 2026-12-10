import { prisma } from '@/libs/prisma'

import type {
  ActiveRegistrationSummary,
  ParticipantDashboardPayload,
  ParticipantProfileData,
  ParticipantTrainingRow,
  UpcomingSessionSummary
} from '@/hooks/participant/useParticipantDashboard'

export type ServiceResult<T> =
  | { success: true; statusCode: number; message?: string; data: T }
  | { success: false; statusCode: number; message: string }

const REQUIRED_PROFILE_CHECKS: Array<{
  key: keyof ParticipantProfileData
  label: string
}> = [
  { key: 'fullName', label: 'Nama Lengkap' },
  { key: 'nik', label: 'NIK' },
  { key: 'phone', label: 'No. HP / WhatsApp' },
  { key: 'gender', label: 'Jenis Kelamin' },
  { key: 'education', label: 'Pendidikan Terakhir' },
  { key: 'address', label: 'Alamat Domisili' }
]

const hasValue = (val: unknown): boolean => {
  if (val === null || val === undefined) return false
  return String(val).trim().length > 0
}

export const ParticipantDashboardService = {
  async getDashboardByUserId(userId: string): Promise<ServiceResult<ParticipantDashboardPayload>> {
    const cleanUserId = typeof userId === 'string' ? userId.trim() : ''

    if (!cleanUserId) {
      return { success: false, statusCode: 401, message: 'Sesi pengguna tidak valid.' }
    }

    const user = await prisma.user.findFirst({
      where: {
        id: cleanUserId,
        deletedAt: null
      },
      select: {
        id: true,
        fullName: true,
        profile: {
          select: {
            nik: true,
            phone: true,
            birthPlace: true,
            birthDate: true,
            gender: true,
            address: true
          }
        },
        participantProfile: {
          select: {
            education: true,
            occupation: true,
            companyName: true,
            businessName: true,
            businessField: true,
            motivation: true
          }
        },
        trainingRegistrations: {
          orderBy: { registeredAt: 'desc' },
          take: 5,
          select: {
            id: true,
            registrationCode: true,
            trainingId: true,
            registrationStatus: true,
            reviewedByName: true,
            adminNotes: true,
            rejectionReason: true,
            registeredAt: true,
            training: {
              select: {
                title: true,
                batchLabel: true
              }
            }
          }
        },
        trainingParticipations: {
          where: {
            training: {
              deletedAt: null
            }
          },
          orderBy: { joinedAt: 'desc' },
          select: {
            id: true,
            trainingId: true,
            attendanceStatus: true,
            training: {
              select: {
                code: true,
                title: true,
                batchLabel: true,
                status: true,
                startDate: true,
                sessions: {
                  orderBy: { sessionNumber: 'asc' },
                  select: {
                    id: true,
                    sessionNumber: true,
                    title: true,
                    sessionDate: true,
                    location: true,
                    status: true
                  }
                }
              }
            },
            assessments: {
              take: 1,
              select: {
                finalScore: true
              }
            },
            certificates: {
              where: {
                status: 'ISSUED'
              },
              take: 1,
              select: {
                id: true
              }
            }
          }
        }
      }
    })

    if (!user) {
      return { success: false, statusCode: 404, message: 'Data peserta tidak ditemukan.' }
    }

    const profileData: ParticipantProfileData = {
      fullName: user.fullName ?? '',
      nik: user.profile?.nik ?? '',
      phone: user.profile?.phone ?? '',
      birthPlace: user.profile?.birthPlace ?? '',
      birthDate: user.profile?.birthDate ? user.profile.birthDate.toISOString().slice(0, 10) : '',
      gender: user.profile?.gender ?? '',
      address: user.profile?.address ?? '',
      education: user.participantProfile?.education ?? '',
      occupation: user.participantProfile?.occupation ?? '',
      companyName: user.participantProfile?.companyName ?? '',
      businessName: user.participantProfile?.businessName ?? '',
      businessField: user.participantProfile?.businessField ?? '',
      motivation: user.participantProfile?.motivation ?? ''
    }

    const missingFields = REQUIRED_PROFILE_CHECKS.filter(item => !hasValue(profileData[item.key])).map(
      item => item.label
    )

    const completedCount = REQUIRED_PROFILE_CHECKS.length - missingFields.length
    const percentage = Math.round((completedCount / REQUIRED_PROFILE_CHECKS.length) * 100)
    const isComplete = missingFields.length === 0

    // Pendaftaran aktif/terbaru (prioritaskan PENDING / WAITLISTED / APPROVED yang sedang berjalan)
    const prioritizedReg =
      user.trainingRegistrations.find(r =>
        ['PENDING', 'WAITLISTED', 'APPROVED'].includes(r.registrationStatus)
      ) ?? user.trainingRegistrations[0]

    const activeRegistration: ActiveRegistrationSummary | null = prioritizedReg
      ? {
        id: prioritizedReg.id,
        registrationCode: prioritizedReg.registrationCode,
        trainingId: prioritizedReg.trainingId,
        trainingTitle: prioritizedReg.training.title,
        batchLabel: prioritizedReg.training.batchLabel,
        status: prioritizedReg.registrationStatus,
        reviewedByName: prioritizedReg.reviewedByName,
        adminNotes: prioritizedReg.adminNotes,
        rejectionReason: prioritizedReg.rejectionReason,
        registeredAt: prioritizedReg.registeredAt.toISOString()
      }
      : null

    const now = new Date()
    let upcomingSession: UpcomingSessionSummary | null = null
    let activeTrainingsCount = 0
    let completedTrainingsCount = 0
    let certificatesCount = 0

    const trainings: ParticipantTrainingRow[] = user.trainingParticipations.map(tp => {
      const tStatus = tp.training.status
      const isCompleted =
        tp.attendanceStatus === 'COMPLETED' || tStatus === 'COMPLETED' || tStatus === 'CANCELLED'

      if (isCompleted) {
        completedTrainingsCount += 1
      } else if (['OPEN', 'ONGOING'].includes(tStatus)) {
        activeTrainingsCount += 1
      }

      const hasCertificate = tp.certificates.length > 0
      if (hasCertificate) {
        certificatesCount += 1
      }

      const totalSessions = tp.training.sessions.length
      const completedSessions = tp.training.sessions.filter(
        s => s.status === 'COMPLETED' || new Date(s.sessionDate) < now
      ).length

      for (const s of tp.training.sessions) {
        const sDate = new Date(s.sessionDate)
        if (s.status !== 'CANCELLED' && (sDate >= now || s.status === 'ONGOING')) {
          if (!upcomingSession || sDate < new Date(upcomingSession.sessionDate)) {
            upcomingSession = {
              id: s.id,
              trainingId: tp.trainingId,
              trainingTitle: tp.training.title,
              sessionNumber: s.sessionNumber,
              title: s.title,
              sessionDate: sDate.toISOString(),
              location: s.location
            }
          }
        }
      }

      const rawScore = tp.assessments[0]?.finalScore
      const finalScore = rawScore !== undefined && rawScore !== null ? Number(rawScore) : null

      return {
        id: tp.id,
        trainingId: tp.trainingId,
        code: tp.training.code,
        title: tp.training.title,
        batchLabel: tp.training.batchLabel,
        status: tStatus,
        attendanceStatus: tp.attendanceStatus,
        completedSessions,
        totalSessions,
        finalScore,
        hasCertificate,
        href: `/participant/trainings/${tp.trainingId}`
      }
    })

    return {
      success: true,
      statusCode: 200,
      data: {
        userName: user.fullName || 'Peserta',
        profile: profileData,
        profileCompletion: {
          percentage,
          isComplete,
          missingFields
        },
        stats: {
          activeTrainingsCount,
          completedTrainingsCount,
          certificatesCount
        },
        activeRegistration,
        upcomingSession,
        trainings
      }
    }
  },

  async updateBiodataByUserId(
    userId: string,
    payload: Partial<ParticipantProfileData>
  ): Promise<ServiceResult<{ updated: true }>> {
    const cleanUserId = typeof userId === 'string' ? userId.trim() : ''

    if (!cleanUserId) {
      return { success: false, statusCode: 401, message: 'Sesi pengguna tidak valid.' }
    }

    const fullName = typeof payload.fullName === 'string' ? payload.fullName.trim() : ''
    const nik = typeof payload.nik === 'string' ? payload.nik.trim() : ''
    const phone = typeof payload.phone === 'string' ? payload.phone.trim() : ''
    const address = typeof payload.address === 'string' ? payload.address.trim() : ''
    const education = typeof payload.education === 'string' ? payload.education.trim() : ''

    if (!fullName || !nik || !phone || !address || !education) {
      return {
        success: false,
        statusCode: 400,
        message: 'Nama lengkap, NIK, No. HP, pendidikan terakhir, dan alamat wajib diisi.'
      }
    }

    const birthDateVal =
      payload.birthDate && String(payload.birthDate).trim()
        ? new Date(String(payload.birthDate).trim())
        : null

    const validBirthDate =
      birthDateVal && !Number.isNaN(birthDateVal.getTime()) ? birthDateVal : null

    const genderVal =
      payload.gender === 'MALE' || payload.gender === 'FEMALE' ? payload.gender : null

    await prisma.$transaction(async tx => {
      await tx.user.update({
        where: { id: cleanUserId },
        data: {
          fullName,
          updatedById: cleanUserId
        }
      })

      await tx.profile.upsert({
        where: { userId: cleanUserId },
        create: {
          userId: cleanUserId,
          nik,
          phone,
          birthPlace: payload.birthPlace?.trim() || null,
          birthDate: validBirthDate,
          gender: genderVal,
          address
        },
        update: {
          nik,
          phone,
          birthPlace: payload.birthPlace?.trim() || null,
          birthDate: validBirthDate,
          gender: genderVal,
          address
        }
      })

      await tx.participantProfile.upsert({
        where: { userId: cleanUserId },
        create: {
          userId: cleanUserId,
          education,
          occupation: payload.occupation?.trim() || null,
          companyName: payload.companyName?.trim() || null,
          businessName: payload.businessName?.trim() || null,
          businessField: payload.businessField?.trim() || null,
          motivation: payload.motivation?.trim() || null
        },
        update: {
          education,
          occupation: payload.occupation?.trim() || null,
          companyName: payload.companyName?.trim() || null,
          businessName: payload.businessName?.trim() || null,
          businessField: payload.businessField?.trim() || null,
          motivation: payload.motivation?.trim() || null
        }
      })
    })

    return {
      success: true,
      statusCode: 200,
      message: 'Biodata berhasil disimpan.',
      data: { updated: true }
    }
  }
}
