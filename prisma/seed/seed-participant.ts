import {
  AssessmentStatus,
  AttendanceCheckInMethod,
  CertificateStatus,
  EvaluatorSource,
  ParticipantAttendanceStatus,
  type PrismaClient,
  RegistrationHistoryAction,
  RegistrationStatus,
  SessionAttendanceStatus,
  TrainingSessionStatus
} from '@/generated/prisma/client'

const PARTICIPANT_EMAIL = 'participant@nata.com'
const INSTRUCTOR_EMAIL = 'trainer@nata.com'

const TRAINING_CODES = {
  COMPLETED: 'TRN-BJB-2026-01',
  ONGOING: 'TRN-BJB-2026-02',
  OPEN: 'TRN-BJB-2026-03'
} as const

export async function seedParticipantDiskopData(prisma: PrismaClient) {
  const participantUser = await prisma.user.findUnique({
    where: { email: PARTICIPANT_EMAIL },
    select: { id: true, fullName: true, email: true }
  })

  if (!participantUser) {
    throw new Error(
      `Akun peserta "${PARTICIPANT_EMAIL}" belum ditemukan. Jalankan seedUsers terlebih dahulu.`
    )
  }

  const instructorUser = await prisma.user.findUnique({
    where: { email: INSTRUCTOR_EMAIL },
    select: { id: true, fullName: true }
  })

  const trainerProfile = instructorUser
    ? await prisma.trainerProfile.findUnique({
      where: { userId: instructorUser.id },
      select: { id: true }
    })
    : null

  const adminActor = await prisma.user.findFirst({
    where: { isPrimaryAdmin: true },
    select: { id: true, fullName: true }
  })

  const actorId = adminActor?.id ?? instructorUser?.id ?? participantUser.id
  const actorName = adminActor?.fullName ?? instructorUser?.fullName ?? 'Admin DISKOP'

  // Pastikan data profil peserta terisi rapi
  await prisma.profile.upsert({
    where: { userId: participantUser.id },
    update: {
      phone: '081250000005',
      address: 'Jl. Kebun Karet, Kota Banjarbaru',
      regencyName: 'Kota Banjarbaru',
      provinceName: 'Kalimantan Selatan'
    },
    create: {
      userId: participantUser.id,
      phone: '081250000005',
      address: 'Jl. Kebun Karet, Kota Banjarbaru',
      regencyName: 'Kota Banjarbaru',
      provinceName: 'Kalimantan Selatan'
    }
  })

  await prisma.participantProfile.upsert({
    where: { userId: participantUser.id },
    update: {
      participantCode: 'PST-2026-001',
      institution: 'UMKM Banjarbaru',
      education: 'S1',
      graduationYear: '2024',
      occupation: 'Wirausaha',
      businessName: 'Banua Kreatif Banjarbaru',
      businessField: 'Produk Olahan & Kerajinan',
      motivation: 'Meningkatkan standar produksi, pencatatan keuangan, dan skala usaha.',
      batchLabel: 'Angkatan 2026',
      verificationStatus: 'VERIFIED',
      verifiedAt: new Date('2026-08-12T08:00:00.000Z')
    },
    create: {
      userId: participantUser.id,
      participantCode: 'PST-2026-001',
      institution: 'UMKM Banjarbaru',
      education: 'S1',
      graduationYear: '2024',
      occupation: 'Wirausaha',
      businessName: 'Banua Kreatif Banjarbaru',
      businessField: 'Produk Olahan & Kerajinan',
      motivation: 'Meningkatkan standar produksi, pencatatan keuangan, dan skala usaha.',
      batchLabel: 'Angkatan 2026',
      verificationStatus: 'VERIFIED',
      verifiedAt: new Date('2026-08-12T08:00:00.000Z')
    }
  })

  const trainings = await prisma.training.findMany({
    where: {
      code: {
        in: [TRAINING_CODES.COMPLETED, TRAINING_CODES.ONGOING, TRAINING_CODES.OPEN]
      }
    },
    include: {
      sessions: {
        orderBy: { sessionNumber: 'asc' }
      }
    }
  })

  const completedTraining = trainings.find(t => t.code === TRAINING_CODES.COMPLETED)
  const ongoingTraining = trainings.find(t => t.code === TRAINING_CODES.ONGOING)
  const openTraining = trainings.find(t => t.code === TRAINING_CODES.OPEN)

  if (!completedTraining || !ongoingTraining || !openTraining) {
    throw new Error(
      'Data pelatihan seed belum lengkap. Jalankan seedInstructorDiskopData terlebih dahulu.'
    )
  }

  // Helper upsert pendaftaran + histori awal jika belum ada
  const upsertRegistrationWithHistory = async (params: {
    code: string
    trainingId: string
    status: RegistrationStatus
    registeredAt: Date
    reviewedAt?: Date | null
    rejectionReason?: string | null
    adminNotes?: string | null
  }) => {
    const reg = await prisma.trainingRegistration.upsert({
      where: {
        trainingId_userId: {
          trainingId: params.trainingId,
          userId: participantUser.id
        }
      },
      update: {
        registrationStatus: params.status,
        reviewedAt: params.reviewedAt ?? null,
        reviewedById: params.reviewedAt ? actorId : null,
        reviewedByName: params.reviewedAt ? actorName : null,
        rejectionReason: params.rejectionReason ?? null,
        adminNotes: params.adminNotes ?? null
      },
      create: {
        registrationCode: params.code,
        trainingId: params.trainingId,
        userId: participantUser.id,
        registrationStatus: params.status,
        registeredAt: params.registeredAt,
        reviewedAt: params.reviewedAt ?? null,
        reviewedById: params.reviewedAt ? actorId : null,
        reviewedByName: params.reviewedAt ? actorName : null,
        rejectionReason: params.rejectionReason ?? null,
        adminNotes: params.adminNotes ?? null
      }
    })

    const existingHist = await prisma.registrationHistory.findFirst({
      where: { registrationId: reg.id },
      select: { id: true }
    })

    if (!existingHist) {
      await prisma.registrationHistory.create({
        data: {
          registrationId: reg.id,
          action:
            params.status === RegistrationStatus.APPROVED
              ? RegistrationHistoryAction.APPROVED
              : params.status === RegistrationStatus.REJECTED
                ? RegistrationHistoryAction.REJECTED
                : RegistrationHistoryAction.SUBMITTED,
          previousStatus:
            params.status === RegistrationStatus.PENDING ? null : RegistrationStatus.PENDING,
          newStatus: params.status,
          description:
            params.status === RegistrationStatus.APPROVED
              ? `Pendaftaran ${params.code} disetujui oleh ${actorName}.`
              : params.status === RegistrationStatus.REJECTED
                ? `Pendaftaran ${params.code} belum disetujui: ${params.rejectionReason ?? 'Kuota terbatas'}.`
                : `Pendaftaran ${params.code} dikirim dan menunggu verifikasi admin.`,
          changedById: params.status === RegistrationStatus.PENDING ? participantUser.id : actorId,
          changedByName:
            params.status === RegistrationStatus.PENDING ? participantUser.fullName : actorName,
          changedAt: params.reviewedAt ?? params.registeredAt
        }
      })
    }

    return reg
  }

  // 1. Pelatihan COMPLETED (TRN-BJB-2026-01): APPROVED + COMPLETED + Nilai + Sertifikat
  await upsertRegistrationWithHistory({
    code: 'REG-PST-2026-001',
    trainingId: completedTraining.id,
    status: RegistrationStatus.APPROVED,
    registeredAt: new Date('2026-08-13T02:00:00.000Z'),
    reviewedAt: new Date('2026-08-14T04:00:00.000Z'),
    adminNotes: 'Berkas lengkap dan sesuai sasaran UMKM Banjarbaru.'
  })

  const completedParticipant = await prisma.trainingParticipant.upsert({
    where: {
      trainingId_userId: {
        trainingId: completedTraining.id,
        userId: participantUser.id
      }
    },
    update: {
      attendanceStatus: ParticipantAttendanceStatus.COMPLETED
    },
    create: {
      trainingId: completedTraining.id,
      userId: participantUser.id,
      attendanceStatus: ParticipantAttendanceStatus.COMPLETED
    }
  })

  for (const session of completedTraining.sessions) {
    if (session.status !== TrainingSessionStatus.SCHEDULED) {
      await prisma.sessionAttendance.upsert({
        where: {
          sessionId_participantId: {
            sessionId: session.id,
            participantId: completedParticipant.id
          }
        },
        update: {
          status: SessionAttendanceStatus.PRESENT,
          method: AttendanceCheckInMethod.QR_CODE,
          checkInAt: session.sessionDate,
          recordedById: instructorUser?.id ?? actorId
        },
        create: {
          sessionId: session.id,
          participantId: completedParticipant.id,
          status: SessionAttendanceStatus.PRESENT,
          method: AttendanceCheckInMethod.QR_CODE,
          checkInAt: session.sessionDate,
          notes: 'Hadir penuh pada sesi pelatihan',
          recordedById: instructorUser?.id ?? actorId
        }
      })
    }
  }

  const finalScore = 87.5
  const assessment = await prisma.trainingAssessment.upsert({
    where: {
      trainingId_participantId: {
        trainingId: completedTraining.id,
        participantId: completedParticipant.id
      }
    },
    update: {
      attendanceScore: 100,
      taskScore: 86,
      examScore: 85,
      practiceScore: 90,
      finalScore,
      gradeLabel: 'A',
      isPassed: true,
      status: AssessmentStatus.PASSED,
      feedback: 'Perhitungan HPP dan studi kasus biaya usaha sangat rapi.',
      gradedById: instructorUser?.id ?? actorId,
      gradedAt: completedTraining.endDate ?? new Date('2026-08-20T09:00:00.000Z')
    },
    create: {
      trainingId: completedTraining.id,
      participantId: completedParticipant.id,
      attendanceScore: 100,
      taskScore: 86,
      examScore: 85,
      practiceScore: 90,
      finalScore,
      gradeLabel: 'A',
      isPassed: true,
      status: AssessmentStatus.PASSED,
      feedback: 'Perhitungan HPP dan studi kasus biaya usaha sangat rapi.',
      gradedById: instructorUser?.id ?? actorId,
      gradedAt: completedTraining.endDate ?? new Date('2026-08-20T09:00:00.000Z')
    }
  })

  await prisma.trainingCertificate.upsert({
    where: {
      trainingId_participantId: {
        trainingId: completedTraining.id,
        participantId: completedParticipant.id
      }
    },
    update: {
      assessmentId: assessment.id,
      status: CertificateStatus.ISSUED,
      issuedById: instructorUser?.id ?? actorId
    },
    create: {
      certificateNumber: `CERT-${completedTraining.code}-PST2026001`,
      trainingId: completedTraining.id,
      participantId: completedParticipant.id,
      assessmentId: assessment.id,
      status: CertificateStatus.ISSUED,
      issuedAt: completedTraining.endDate ?? new Date('2026-08-20T09:00:00.000Z'),
      issuedById: instructorUser?.id ?? actorId,
      metadata: {
        participantName: participantUser.fullName,
        instructorName: instructorUser?.fullName ?? 'Instruktur DISKOP',
        finalScore,
        gradeLabel: 'A'
      }
    }
  })

  if (trainerProfile) {
    const existingRating = await prisma.trainerRating.findFirst({
      where: {
        trainerProfileId: trainerProfile.id,
        trainingId: completedTraining.id,
        reviewerId: participantUser.id
      },
      select: { id: true }
    })

    if (!existingRating) {
      await prisma.trainerRating.create({
        data: {
          trainerProfileId: trainerProfile.id,
          reviewerId: participantUser.id,
          evaluatorSource: EvaluatorSource.PARTICIPANT,
          trainingId: completedTraining.id,
          rating: 5,
          title: 'Sangat membantu hitung HPP usaha',
          comment:
            'Penjelasan jelas dan langsung bisa diterapkan untuk menghitung biaya produksi UMKM.',
          isVisible: true
        }
      })
    }

    const allRatings = await prisma.trainerRating.findMany({
      where: { trainerProfileId: trainerProfile.id, isVisible: true },
      select: { rating: true }
    })

    const totalReviews = allRatings.length
    const avgRating =
      totalReviews > 0
        ? Number((allRatings.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(2))
        : 0

    const distinctParticipants = await prisma.trainingParticipant.findMany({
      where: {
        training: {
          instructors: {
            some: { trainerProfileId: trainerProfile.id }
          }
        }
      },
      select: { userId: true },
      distinct: ['userId']
    })

    await prisma.trainerProfile.update({
      where: { id: trainerProfile.id },
      data: {
        rating: avgRating,
        totalReviews,
        totalParticipants: distinctParticipants.length
      }
    })
  }

  // 2. Pelatihan ONGOING (TRN-BJB-2026-02): APPROVED + ATTENDED (Sesi 1 hadir, Sesi 2 jadwal terdekat)
  await upsertRegistrationWithHistory({
    code: 'REG-PST-2026-002',
    trainingId: ongoingTraining.id,
    status: RegistrationStatus.APPROVED,
    registeredAt: new Date('2026-11-18T03:00:00.000Z'),
    reviewedAt: new Date('2026-11-19T05:00:00.000Z'),
    adminNotes: 'Disetujui untuk mengikuti kelas berjalan.'
  })

  const ongoingParticipant = await prisma.trainingParticipant.upsert({
    where: {
      trainingId_userId: {
        trainingId: ongoingTraining.id,
        userId: participantUser.id
      }
    },
    update: {
      attendanceStatus: ParticipantAttendanceStatus.ATTENDED
    },
    create: {
      trainingId: ongoingTraining.id,
      userId: participantUser.id,
      attendanceStatus: ParticipantAttendanceStatus.ATTENDED
    }
  })

  for (const session of ongoingTraining.sessions) {
    if (session.status !== TrainingSessionStatus.SCHEDULED) {
      await prisma.sessionAttendance.upsert({
        where: {
          sessionId_participantId: {
            sessionId: session.id,
            participantId: ongoingParticipant.id
          }
        },
        update: {
          status: SessionAttendanceStatus.PRESENT,
          method: AttendanceCheckInMethod.SELF_CHECKIN,
          checkInAt: session.sessionDate,
          recordedById: instructorUser?.id ?? actorId
        },
        create: {
          sessionId: session.id,
          participantId: ongoingParticipant.id,
          status: SessionAttendanceStatus.PRESENT,
          method: AttendanceCheckInMethod.SELF_CHECKIN,
          checkInAt: session.sessionDate,
          notes: 'Hadir pada sesi berjalan',
          recordedById: instructorUser?.id ?? actorId
        }
      })
    }
  }

  // 3. Pelatihan OPEN (TRN-BJB-2026-03): PENDING (contoh pendaftaran menunggu ACC admin)
  await upsertRegistrationWithHistory({
    code: 'REG-PST-2026-003',
    trainingId: openTraining.id,
    status: RegistrationStatus.PENDING,
    registeredAt: new Date('2026-12-01T07:30:00.000Z'),
    adminNotes: 'Menunggu pemeriksaan berkas oleh admin pelatihan.'
  })

  console.log(
    `✅ Seeded participant DISKOP data (${participantUser.email}) linked to instructor (${INSTRUCTOR_EMAIL})`
  )
}
