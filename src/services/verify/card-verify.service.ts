import { ParticipantAttendanceStatus } from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'

export type VerifiedCardTrainingItem = {
  id: string
  code: string
  title: string
  batchLabel: string | null
  method: string
  status: string
  startDate: string | null
  endDate: string | null
}

export type VerifiedCardPayload = {
  cardType: 'PARTICIPANT' | 'TRAINER'
  code: string
  publicId: string
  fullName: string
  avatarUrl: string | null
  statusLabel: string
  isVerified: boolean
  isActive: boolean
  roleTitle: string
  institution: string | null
  specialization: string | null
  verificationCode: string
  institutionName: string
  applicationName: string
  selectedTrainingCode: string | null
  trainings: VerifiedCardTrainingItem[]
}

export const CardVerifyService = {
  async verifyCard(
    rawCode: string,
    options?: { type?: string | null; trainingCode?: string | null }
  ): Promise<VerifiedCardPayload | null> {
    const cleanCode = decodeURIComponent(String(rawCode ?? '')).trim()
    if (!cleanCode) return null

    const preferredType = String(options?.type ?? '').trim().toLowerCase()
    const selectedTrainingCode = options?.trainingCode?.trim() || null

    const setting = await prisma.systemGeneralSetting.findUnique({
      where: { key: 'DEFAULT' }
    })

    const institutionName = setting?.institutionName || 'DINAS KOPERASI DAN UMKM'
    const applicationName = setting?.applicationName || 'PEMERINTAH KOTA BANJARBARU'

    const tryParticipant = async (): Promise<VerifiedCardPayload | null> => {
      const pstSuffix =
        cleanCode.toUpperCase().startsWith('PST-') && cleanCode.length > 4
          ? cleanCode.slice(4).toLowerCase()
          : null

      const partProfile = await prisma.participantProfile.findFirst({
        where: {
          OR: [
            { participantCode: cleanCode },
            { id: cleanCode },
            {
              user: {
                deletedAt: null,
                OR: [
                  { publicId: cleanCode },
                  { id: cleanCode },
                  ...(pstSuffix ? [{ publicId: { startsWith: pstSuffix } }] : [])
                ]
              }
            }
          ]
        },
        include: {
          user: {
            select: {
              id: true,
              publicId: true,
              fullName: true,
              status: true,
              isActive: true,
              profile: {
                select: {
                  avatarUrl: true
                }
              },
              trainingParticipations: {
                where: {
                  attendanceStatus: { not: ParticipantAttendanceStatus.CANCELLED },
                  training: { deletedAt: null }
                },
                orderBy: { joinedAt: 'desc' },
                take: 10,
                include: {
                  training: {
                    select: {
                      id: true,
                      code: true,
                      title: true,
                      batchLabel: true,
                      method: true,
                      status: true,
                      startDate: true,
                      endDate: true
                    }
                  }
                }
              }
            }
          }
        }
      })

      if (!partProfile?.user) return null

      const cardCode =
        partProfile.participantCode ||
        `PST-${partProfile.user.publicId.slice(0, 8).toUpperCase()}`

      const isVerified = partProfile.verificationStatus === 'VERIFIED'
      const isActive = partProfile.user.isActive && partProfile.user.status === 'ACTIVE'

      return {
        cardType: 'PARTICIPANT',
        code: cardCode,
        publicId: partProfile.user.publicId,
        fullName: partProfile.user.fullName,
        avatarUrl: partProfile.user.profile?.avatarUrl ?? null,
        statusLabel: isVerified
          ? 'Terverifikasi'
          : partProfile.verificationStatus === 'REJECTED'
            ? 'Ditolak'
            : 'Menunggu Verifikasi',
        isVerified,
        isActive,
        roleTitle: 'Peserta Pelatihan',
        institution:
          partProfile.institution ||
          partProfile.companyName ||
          partProfile.businessName ||
          null,
        specialization: partProfile.occupation || null,
        verificationCode: `DSKP-${partProfile.user.publicId.replace(/-/g, '').slice(0, 4).toUpperCase()}`,
        institutionName,
        applicationName,
        selectedTrainingCode,
        trainings: partProfile.user.trainingParticipations.map(tp => ({
          id: tp.training.id,
          code: tp.training.code,
          title: tp.training.title,
          batchLabel: tp.training.batchLabel,
          method: String(tp.training.method),
          status: String(tp.attendanceStatus),
          startDate: tp.training.startDate ? tp.training.startDate.toISOString() : null,
          endDate: tp.training.endDate ? tp.training.endDate.toISOString() : null
        }))
      }
    }

    const tryTrainer = async (): Promise<VerifiedCardPayload | null> => {
      const trnSuffix =
        cleanCode.toUpperCase().startsWith('TRN-') && cleanCode.length > 4
          ? cleanCode.slice(4)
          : null

      const trainerProfile = await prisma.trainerProfile.findFirst({
        where: {
          OR: [
            { trainerCode: cleanCode },
            { id: cleanCode },
            ...(trnSuffix ? [{ trainerCode: { endsWith: trnSuffix } }, { id: { endsWith: trnSuffix } }] : []),
            {
              user: {
                deletedAt: null,
                OR: [{ publicId: cleanCode }, { id: cleanCode }]
              }
            }
          ]
        },
        include: {
          organization: {
            select: { name: true }
          },
          user: {
            select: {
              id: true,
              publicId: true,
              fullName: true,
              status: true,
              isActive: true,
              profile: {
                select: {
                  avatarUrl: true
                }
              }
            }
          },
          trainingAssignments: {
            where: {
              training: { deletedAt: null }
            },
            orderBy: { assignedAt: 'desc' },
            take: 10,
            include: {
              training: {
                select: {
                  id: true,
                  code: true,
                  title: true,
                  batchLabel: true,
                  method: true,
                  status: true,
                  startDate: true,
                  endDate: true
                }
              }
            }
          }
        }
      })

      if (!trainerProfile?.user) return null

      const cardCode =
        trainerProfile.trainerCode || `TRN-${trainerProfile.id.slice(-8).toUpperCase()}`
      const isActive =
        trainerProfile.user.isActive &&
        trainerProfile.engagementStatus === 'ACTIVE'

      return {
        cardType: 'TRAINER',
        code: cardCode,
        publicId: trainerProfile.user.publicId,
        fullName: trainerProfile.user.fullName,
        avatarUrl: trainerProfile.user.profile?.avatarUrl ?? null,
        statusLabel:
          trainerProfile.engagementStatus === 'ACTIVE'
            ? 'Pelatih Aktif'
            : trainerProfile.engagementStatus === 'ENDED'
              ? 'Penugasan Berakhir'
              : 'Nonaktif',
        isVerified: Boolean(trainerProfile.isVerified || isActive),
        isActive,
        roleTitle: trainerProfile.position || 'Instruktur / Pelatih',
        institution:
          trainerProfile.organizationName ||
          trainerProfile.organization?.name ||
          trainerProfile.institution ||
          null,
        specialization: trainerProfile.specialization || null,
        verificationCode: `TRN-${cardCode.replace(/[^A-Z0-9]/gi, '').slice(-8).toUpperCase()}`,
        institutionName,
        applicationName,
        selectedTrainingCode,
        trainings: trainerProfile.trainingAssignments.map(ta => ({
          id: ta.training.id,
          code: ta.training.code,
          title: ta.training.title,
          batchLabel: ta.training.batchLabel,
          method: String(ta.training.method),
          status: ta.isLead ? 'Pelatih Utama' : 'Instruktur',
          startDate: ta.training.startDate ? ta.training.startDate.toISOString() : null,
          endDate: ta.training.endDate ? ta.training.endDate.toISOString() : null
        }))
      }
    }

    if (preferredType === 'trainer') {
      return (await tryTrainer()) ?? (await tryParticipant())
    }

    return (await tryParticipant()) ?? (await tryTrainer())
  }
}
