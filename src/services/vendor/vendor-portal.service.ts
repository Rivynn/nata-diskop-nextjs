import { CertificateStatus, ParticipantAttendanceStatus } from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'

export type VendorCompanySummaryDTO = {
  id: number
  vendorCode: string
  companyName: string
  industrySector: string
  city: string
  address: string | null
  contactPerson: string
  contactRole: string | null
  contactEmail: string
  contactPhone: string
  logoUrl: string | null
  status: string
  activeMou: {
    id: number
    mouNumber: string | null
    status: string
    mouStartDate: string | null
    mouEndDate: string | null
    daysRemaining: number | null
    fileName: string | null
    fileUrl: string | null
    notes: string | null
  } | null
}

export type VendorTrainerMonitorDTO = {
  id: string
  userId: string
  trainerCode: string | null
  fullName: string
  email: string | null
  phone: string | null
  avatarUrl: string | null
  position: string | null
  specialization: string | null
  engagementType: string
  engagementStatus: string
  isVerified: boolean
  rating: number
  totalReviews: number
  totalTrainings: number
  totalParticipants: number
  expertises: string[]
  assignedTrainings: {
    id: string
    code: string
    title: string
    batchLabel: string | null
    status: string
    isLead: boolean
    startDate: string | null
    endDate: string | null
  }[]
  recentReviews: {
    id: string
    rating: number
    title: string | null
    comment: string | null
    evaluatorSource: string
    reviewerName: string | null
    trainingTitle: string | null
    createdAt: string
  }[]
}

export type VendorTrainingMonitorDTO = {
  id: string
  code: string
  slug: string
  title: string
  batchLabel: string | null
  categoryName: string | null
  status: string
  method: string
  level: string
  isCollaborative: boolean
  isDirectVendor: boolean
  startDate: string | null
  endDate: string | null
  quota: number
  totalSessions: number
  completedSessions: number
  totalParticipants: number
  passedCount: number
  certificatesCount: number
  averageScore: number | null
  instructors: {
    id: string
    fullName: string
    isLead: boolean
    isVendorTrainer: boolean
    specialization: string | null
    avatarUrl: string | null
  }[]
}

export type VendorGraduateRankDTO = {
  rank: number
  trainingRank: number
  tier: 'TOP_1' | 'TOP_3' | 'PASSED'
  participantId: string
  userId: string
  participantCode: string | null
  fullName: string
  email: string | null
  phone: string | null
  avatarUrl: string | null
  regencyName: string | null
  provinceName: string | null
  education: string | null
  major: string | null
  institution: string | null
  occupation: string | null
  businessName: string | null
  trainingId: string
  trainingCode: string
  trainingTitle: string
  batchLabel: string | null
  trainingEndDate: string | null
  attendancePercent: number
  attendanceScore: number | null
  taskScore: number | null
  examScore: number | null
  practiceScore: number | null
  finalScore: number
  gradeLabel: string | null
  isPassed: boolean
  feedback: string | null
  certificateNumber: string | null
  certificateStatus: string | null
  certificateIssuedAt: string | null
}

export type VendorOverviewDTO = {
  linked: boolean
  user: {
    id: string
    fullName: string
    email: string | null
  }
  company: VendorCompanySummaryDTO | null
  stats: {
    totalTrainings: number
    activeTrainings: number
    totalTrainers: number
    averageTrainerRating: number
    totalParticipants: number
    totalPassed: number
    passRatePercent: number
    certificatesIssued: number
  }
  topGraduates: VendorGraduateRankDTO[]
  trainings: VendorTrainingMonitorDTO[]
  trainers: VendorTrainerMonitorDTO[]
}

function toNum(value: unknown): number | null {
  if (value === null || value === undefined) return null
  const num = Number(value)

  return Number.isFinite(num) ? Math.round(num * 100) / 100 : null
}

function computeDaysRemaining(endDate: Date | null): number | null {
  if (!endDate) return null
  const diffMs = endDate.getTime() - Date.now()

  return Math.ceil(diffMs / (1000 * 60 * 60 * 24))
}

async function resolveVendorContext(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      email: true,
      roles: {
        include: {
          role: { select: { name: true, panel: true, isActive: true } }
        }
      },
      vendorProfile: {
        select: {
          id: true,
          vendorId: true,
          position: true,
          isPrimaryPic: true
        }
      }
    }
  })

  if (!user) return null

  let vendorId = user.vendorProfile?.vendorId ?? null

  if (!vendorId && user.email) {
    const matchedByEmail = await prisma.vendor.findFirst({
      where: {
        deletedAt: null,
        contactEmail: user.email
      },
      select: { id: true }
    })

    if (matchedByEmail) {
      vendorId = matchedByEmail.id
      await prisma.vendorProfile
        .upsert({
          where: { userId: user.id },
          create: {
            userId: user.id,
            vendorId: matchedByEmail.id,
            isPrimaryPic: true
          },
          update: {
            vendorId: matchedByEmail.id
          }
        })
        .catch(() => null)
    }
  }

  if (!vendorId) {
    return {
      user,
      vendor: null
    }
  }

  const vendor = await prisma.vendor.findFirst({
    where: { id: vendorId, deletedAt: null },
    include: {
      mouDocuments: {
        where: { deletedAt: null },
        orderBy: [{ isCurrent: 'desc' }, { createdAt: 'desc' }]
      },
      statusHistory: {
        orderBy: { changedAt: 'desc' },
        include: {
          changedBy: { select: { fullName: true } }
        }
      }
    }
  })

  return { user, vendor }
}

async function loadVendorTrainingsAndTrainers(vendorId: number) {
  const [trainers, trainings] = await Promise.all([
    prisma.trainerProfile.findMany({
      where: { vendorId },
      orderBy: [{ rating: 'desc' }, { totalTrainings: 'desc' }],
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            profile: { select: { avatarUrl: true, phone: true } }
          }
        },
        expertises: {
          include: {
            expertise: { select: { name: true } }
          }
        },
        trainingAssignments: {
          orderBy: { assignedAt: 'desc' },
          include: {
            training: {
              select: {
                id: true,
                code: true,
                title: true,
                batchLabel: true,
                status: true,
                startDate: true,
                endDate: true,
                deletedAt: true
              }
            }
          }
        },
        ratings: {
          where: { isVisible: true },
          orderBy: { createdAt: 'desc' },
          take: 5,
          include: {
            reviewer: { select: { fullName: true } },
            training: { select: { title: true } }
          }
        }
      }
    }),
    prisma.training.findMany({
      where: {
        deletedAt: null,
        OR: [
          { vendorId },
          {
            instructors: {
              some: {
                trainerProfile: { vendorId }
              }
            }
          }
        ]
      },
      orderBy: [{ startDate: 'desc' }, { createdAt: 'desc' }],
      include: {
        category: { select: { name: true } },
        instructors: {
          orderBy: [{ isLead: 'desc' }, { assignedAt: 'asc' }],
          include: {
            trainerProfile: {
              select: {
                id: true,
                vendorId: true,
                specialization: true,
                user: {
                  select: {
                    fullName: true,
                    profile: { select: { avatarUrl: true } }
                  }
                }
              }
            }
          }
        },
        sessions: {
          select: { id: true, status: true }
        },
        participants: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
                profile: {
                  select: {
                    phone: true,
                    regencyName: true,
                    provinceName: true,
                    avatarUrl: true
                  }
                },
                participantProfile: {
                  select: {
                    participantCode: true,
                    education: true,
                    major: true,
                    institution: true,
                    occupation: true,
                    businessName: true
                  }
                }
              }
            },
            assessments: {
              orderBy: { updatedAt: 'desc' },
              take: 1
            },
            certificates: {
              where: { status: CertificateStatus.ISSUED },
              orderBy: { issuedAt: 'desc' },
              take: 1
            },
            sessionAttendances: {
              select: { status: true }
            }
          }
        }
      }
    })
  ])

  const trainerDtos: VendorTrainerMonitorDTO[] = trainers.map(tp => {
    const activeTrainings = tp.trainingAssignments.filter(a => !a.training.deletedAt)

    return {
      id: tp.id,
      userId: tp.userId,
      trainerCode: tp.trainerCode,
      fullName: tp.user.fullName,
      email: tp.user.email,
      phone: tp.user.profile?.phone ?? null,
      avatarUrl: tp.user.profile?.avatarUrl ?? null,
      position: tp.position,
      specialization: tp.specialization,
      engagementType: tp.engagementType,
      engagementStatus: tp.engagementStatus,
      isVerified: tp.isVerified,
      rating: Number(tp.rating ?? 0),
      totalReviews: tp.totalReviews,
      totalTrainings: Math.max(tp.totalTrainings, activeTrainings.length),
      totalParticipants: tp.totalParticipants,
      expertises: tp.expertises.map(e => e.expertise.name),
      assignedTrainings: activeTrainings.map(a => ({
        id: a.training.id,
        code: a.training.code,
        title: a.training.title,
        batchLabel: a.training.batchLabel,
        status: a.training.status,
        isLead: a.isLead,
        startDate: a.training.startDate ? a.training.startDate.toISOString() : null,
        endDate: a.training.endDate ? a.training.endDate.toISOString() : null
      })),
      recentReviews: tp.ratings.map(r => ({
        id: r.id,
        rating: r.rating,
        title: r.title,
        comment: r.comment,
        evaluatorSource: r.evaluatorSource,
        reviewerName: r.reviewer?.fullName ?? null,
        trainingTitle: r.training?.title ?? null,
        createdAt: r.createdAt.toISOString()
      }))
    }
  })

  const rawGraduates: Omit<VendorGraduateRankDTO, 'rank' | 'trainingRank' | 'tier'>[] = []

  const trainingDtos: VendorTrainingMonitorDTO[] = trainings.map(t => {
    const totalSessions = t.sessions.length
    const completedSessions = t.sessions.filter(s => s.status === 'COMPLETED').length
    let passedCount = 0
    let certificatesCount = 0
    const scorePool: number[] = []

    for (const p of t.participants) {
      const assess = p.assessments[0]
      const cert = p.certificates[0]
      const finalScore = toNum(assess?.finalScore)
      const isPassed = Boolean(
        assess?.isPassed ||
          p.attendanceStatus === ParticipantAttendanceStatus.COMPLETED ||
          cert?.status === CertificateStatus.ISSUED
      )

      if (finalScore !== null) scorePool.push(finalScore)
      if (cert) certificatesCount += 1
      if (isPassed) passedCount += 1

      if (!isPassed) continue

      const presentCount = p.sessionAttendances.filter(
        a => a.status === 'PRESENT' || a.status === 'LATE'
      ).length
      const attendancePercent =
        totalSessions > 0
          ? Math.round((presentCount / totalSessions) * 100)
          : Math.round(toNum(assess?.attendanceScore) ?? 100)

      rawGraduates.push({
        participantId: p.id,
        userId: p.userId,
        participantCode: p.user.participantProfile?.participantCode ?? null,
        fullName: p.user.fullName,
        email: p.user.email,
        phone: p.user.profile?.phone ?? null,
        avatarUrl: p.user.profile?.avatarUrl ?? null,
        regencyName: p.user.profile?.regencyName ?? null,
        provinceName: p.user.profile?.provinceName ?? null,
        education: p.user.participantProfile?.education ?? null,
        major: p.user.participantProfile?.major ?? null,
        institution: p.user.participantProfile?.institution ?? null,
        occupation: p.user.participantProfile?.occupation ?? null,
        businessName: p.user.participantProfile?.businessName ?? null,
        trainingId: t.id,
        trainingCode: t.code,
        trainingTitle: t.title,
        batchLabel: t.batchLabel,
        trainingEndDate: t.endDate ? t.endDate.toISOString() : null,
        attendancePercent,
        attendanceScore: toNum(assess?.attendanceScore),
        taskScore: toNum(assess?.taskScore),
        examScore: toNum(assess?.examScore),
        practiceScore: toNum(assess?.practiceScore),
        finalScore: finalScore ?? attendancePercent,
        gradeLabel: assess?.gradeLabel ?? null,
        isPassed: true,
        feedback: assess?.feedback ?? null,
        certificateNumber: cert?.certificateNumber ?? null,
        certificateStatus: cert?.status ?? null,
        certificateIssuedAt: cert?.issuedAt ? cert.issuedAt.toISOString() : null
      })
    }

    const avgScore =
      scorePool.length > 0
        ? Math.round((scorePool.reduce((sum, s) => sum + s, 0) / scorePool.length) * 100) / 100
        : null

    return {
      id: t.id,
      code: t.code,
      slug: t.slug,
      title: t.title,
      batchLabel: t.batchLabel,
      categoryName: t.category?.name ?? null,
      status: t.status,
      method: t.method,
      level: t.level,
      isCollaborative: t.isCollaborative,
      isDirectVendor: t.vendorId === vendorId,
      startDate: t.startDate ? t.startDate.toISOString() : null,
      endDate: t.endDate ? t.endDate.toISOString() : null,
      quota: t.quota,
      totalSessions,
      completedSessions,
      totalParticipants: t.participants.length,
      passedCount,
      certificatesCount,
      averageScore: avgScore,
      instructors: t.instructors.map(inst => ({
        id: inst.id,
        fullName: inst.trainerProfile?.user?.fullName ?? 'Instruktur',
        isLead: inst.isLead,
        isVendorTrainer: inst.trainerProfile?.vendorId === vendorId,
        specialization: inst.trainerProfile?.specialization ?? null,
        avatarUrl: inst.trainerProfile?.user?.profile?.avatarUrl ?? null
      }))
    }
  })

  // Sort graduates globally by finalScore desc -> practiceScore desc -> attendancePercent desc -> certificate
  rawGraduates.sort((a, b) => {
    if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore
    const pDiff = (b.practiceScore ?? 0) - (a.practiceScore ?? 0)

    if (pDiff !== 0) return pDiff
    if (b.attendancePercent !== a.attendancePercent) return b.attendancePercent - a.attendancePercent
    if (Boolean(b.certificateNumber) !== Boolean(a.certificateNumber)) {
      return b.certificateNumber ? 1 : -1
    }

    return a.fullName.localeCompare(b.fullName, 'id')
  })

  const perTrainingRankCounter = new Map<string, number>()

  const rankedGraduates: VendorGraduateRankDTO[] = rawGraduates.map((grad, idx) => {
    const nextTrainingRank = (perTrainingRankCounter.get(grad.trainingId) ?? 0) + 1

    perTrainingRankCounter.set(grad.trainingId, nextTrainingRank)
    const tier: VendorGraduateRankDTO['tier'] =
      nextTrainingRank === 1 ? 'TOP_1' : nextTrainingRank <= 3 ? 'TOP_3' : 'PASSED'

    return {
      ...grad,
      rank: idx + 1,
      trainingRank: nextTrainingRank,
      tier
    }
  })

  return { trainerDtos, trainingDtos, rankedGraduates }
}

function formatCompanySummary(vendor: NonNullable<Awaited<ReturnType<typeof resolveVendorContext>>>['vendor']): VendorCompanySummaryDTO | null {
  if (!vendor) return null
  const activeMou = vendor.mouDocuments.find(m => m.isCurrent) ?? vendor.mouDocuments[0] ?? null

  return {
    id: vendor.id,
    vendorCode: vendor.vendorCode,
    companyName: vendor.companyName,
    industrySector: vendor.industrySector,
    city: vendor.city,
    address: vendor.address ?? null,
    contactPerson: vendor.contactPerson,
    contactRole: vendor.contactRole ?? null,
    contactEmail: vendor.contactEmail,
    contactPhone: vendor.contactPhone,
    logoUrl: vendor.logoUrl ?? null,
    status: vendor.status,
    activeMou: activeMou
      ? {
          id: activeMou.id,
          mouNumber: activeMou.mouNumber ?? null,
          status: activeMou.status,
          mouStartDate: activeMou.mouStartDate ? activeMou.mouStartDate.toISOString() : null,
          mouEndDate: activeMou.mouEndDate ? activeMou.mouEndDate.toISOString() : null,
          daysRemaining: computeDaysRemaining(activeMou.mouEndDate),
          fileName: activeMou.fileName ?? null,
          fileUrl: activeMou.fileUrl ?? null,
          notes: activeMou.notes ?? null
        }
      : null
  }
}

export const VendorPortalService = {
  async hasVendorAccess(userId: string): Promise<boolean> {
    const userRoles = await prisma.userRole.findMany({
      where: { userId },
      include: { role: { select: { name: true, panel: true, isActive: true } } }
    })

    return userRoles.some(
      ur =>
        ur.role.isActive &&
        (ur.role.panel === 'VENDOR' ||
          ur.role.panel === 'ADMIN' ||
          ur.role.name.toUpperCase() === 'VENDOR' ||
          ur.role.name.toUpperCase() === 'ADMIN' ||
          ur.role.name.toUpperCase() === 'SUPER_ADMIN')
    )
  },

  async getOverview(userId: string): Promise<VendorOverviewDTO | null> {
    const resolved = await resolveVendorContext(userId)

    if (!resolved) return null

    const company = formatCompanySummary(resolved.vendor)

    if (!resolved.vendor || !company) {
      return {
        linked: false,
        user: {
          id: resolved.user.id,
          fullName: resolved.user.fullName,
          email: resolved.user.email
        },
        company: null,
        stats: {
          totalTrainings: 0,
          activeTrainings: 0,
          totalTrainers: 0,
          averageTrainerRating: 0,
          totalParticipants: 0,
          totalPassed: 0,
          passRatePercent: 0,
          certificatesIssued: 0
        },
        topGraduates: [],
        trainings: [],
        trainers: []
      }
    }

    const { trainerDtos, trainingDtos, rankedGraduates } = await loadVendorTrainingsAndTrainers(
      resolved.vendor.id
    )

    const totalParticipants = trainingDtos.reduce((s, t) => s + t.totalParticipants, 0)
    const totalPassed = trainingDtos.reduce((s, t) => s + t.passedCount, 0)
    const certificatesIssued = trainingDtos.reduce((s, t) => s + t.certificatesCount, 0)
    const activeTrainings = trainingDtos.filter(
      t => t.status === 'OPEN' || t.status === 'ONGOING'
    ).length
    const ratedTrainers = trainerDtos.filter(tr => tr.rating > 0)
    const averageTrainerRating =
      ratedTrainers.length > 0
        ? Math.round(
            (ratedTrainers.reduce((sum, tr) => sum + tr.rating, 0) / ratedTrainers.length) * 10
          ) / 10
        : 0

    return {
      linked: true,
      user: {
        id: resolved.user.id,
        fullName: resolved.user.fullName,
        email: resolved.user.email
      },
      company,
      stats: {
        totalTrainings: trainingDtos.length,
        activeTrainings,
        totalTrainers: trainerDtos.length,
        averageTrainerRating,
        totalParticipants,
        totalPassed,
        passRatePercent:
          totalParticipants > 0 ? Math.round((totalPassed / totalParticipants) * 100) : 0,
        certificatesIssued
      },
      topGraduates: rankedGraduates.slice(0, 8),
      trainings: trainingDtos,
      trainers: trainerDtos
    }
  },

  async getGraduatesRecap(userId: string) {
    const resolved = await resolveVendorContext(userId)

    if (!resolved) return null

    if (!resolved.vendor) {
      return {
        linked: false as const,
        company: null,
        trainings: [] as VendorTrainingMonitorDTO[],
        graduates: [] as VendorGraduateRankDTO[]
      }
    }

    const { trainingDtos, rankedGraduates } = await loadVendorTrainingsAndTrainers(
      resolved.vendor.id
    )

    return {
      linked: true as const,
      company: formatCompanySummary(resolved.vendor),
      trainings: trainingDtos,
      graduates: rankedGraduates
    }
  },

  async getMouDetails(userId: string) {
    const resolved = await resolveVendorContext(userId)

    if (!resolved) return null

    if (!resolved.vendor) {
      return {
        linked: false as const,
        company: null,
        documents: [],
        statusHistory: []
      }
    }

    return {
      linked: true as const,
      company: formatCompanySummary(resolved.vendor),
      documents: resolved.vendor.mouDocuments.map(doc => ({
        id: doc.id,
        mouNumber: doc.mouNumber ?? null,
        status: doc.status,
        mouStartDate: doc.mouStartDate ? doc.mouStartDate.toISOString() : null,
        mouEndDate: doc.mouEndDate ? doc.mouEndDate.toISOString() : null,
        daysRemaining: computeDaysRemaining(doc.mouEndDate),
        fileName: doc.fileName ?? null,
        fileUrl: doc.fileUrl ?? null,
        isCurrent: doc.isCurrent,
        notes: doc.notes ?? null,
        createdAt: doc.createdAt.toISOString()
      })),
      statusHistory: resolved.vendor.statusHistory.map(h => ({
        id: h.id,
        fromStatus: h.fromStatus ?? null,
        toStatus: h.toStatus,
        reason: h.reason ?? null,
        changedByName: h.changedBy?.fullName ?? 'Sistem',
        changedAt: h.changedAt.toISOString()
      }))
    }
  }
}
