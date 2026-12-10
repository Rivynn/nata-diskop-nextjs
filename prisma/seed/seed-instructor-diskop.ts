import {
  AssessmentStatus,
  AttendanceCheckInMethod,
  CertificateStatus,
  EvaluatorSource,
  ParticipantAttendanceStatus,
  type PrismaClient,
  SessionAttendanceStatus,
  TrainingHistoryAction,
  TrainingInstructorRole,
  TrainingLevel,
  TrainingMaterialType,
  TrainingMethod,
  TrainingSessionStatus,
  TrainingStatus
} from '@/generated/prisma/client'

const INSTRUCTOR_EMAIL = 'trainer@nata.com'

type DummyParticipantSeed = {
  email: string
  username: string
  fullName: string
  phone: string
  institution: string
  businessName: string
  businessField: string
  attendanceStatus: ParticipantAttendanceStatus
  taskScore: number
  examScore: number
  practiceScore: number
  feedback: string
  rating: number
  ratingTitle: string
  ratingComment: string
}

const DUMMY_PARTICIPANTS: DummyParticipantSeed[] = [
  {
    email: 'rizky.umkm.bjb@example.com',
    username: 'rizky_bjb',
    fullName: 'Rizky Pratama Putra',
    phone: '081251001101',
    institution: 'Pelaku UMKM Banjarbaru',
    businessName: 'Sasirangan Borneo Jaya',
    businessField: 'Kriya & Fashion Lokal',
    attendanceStatus: ParticipantAttendanceStatus.COMPLETED,
    taskScore: 88,
    examScore: 85,
    practiceScore: 92,
    feedback: 'Sangat aktif dalam sesi praktik penyusunan struktur biaya dan perhitungan HPP.',
    rating: 5,
    ratingTitle: 'Materi aplikatif dan mudah dipahami',
    ratingComment:
      'Instruktur menjelaskan alur produksi dan pencatatan biaya dengan contoh kasus UMKM Banjarbaru yang relevan.'
  },
  {
    email: 'siti.koperasi.bjb@example.com',
    username: 'siti_koperasi',
    fullName: 'Siti Rahmah',
    phone: '081251001102',
    institution: 'Koperasi Mandiri Sejahtera',
    businessName: 'Koperasi Mandiri Sejahtera',
    businessField: 'Jasa & Simpan Pinjam',
    attendanceStatus: ParticipantAttendanceStatus.COMPLETED,
    taskScore: 84,
    examScore: 82,
    practiceScore: 86,
    feedback: 'Memahami alur standar operasional dan evaluasi kinerja usaha dengan baik.',
    rating: 5,
    ratingTitle: 'Membantu merapikan manajemen usaha',
    ratingComment:
      'Penyampaian sistematis, sabar saat tanya jawab, dan banyak template kerja yang langsung bisa dipakai.'
  },
  {
    email: 'andi.kuliner.bjb@example.com',
    username: 'andi_kuliner',
    fullName: 'Andi Saputra',
    phone: '081251001103',
    institution: 'Kelompok Usaha Kuliner Banjarbaru',
    businessName: 'Dapur Banua Rasa',
    businessField: 'Kuliner & Olahan Pangan',
    attendanceStatus: ParticipantAttendanceStatus.ATTENDED,
    taskScore: 79,
    examScore: 76,
    practiceScore: 81,
    feedback: 'Perlu konsistensi pencatatan stok bahan baku harian pada sesi lanjutan.',
    rating: 4,
    ratingTitle: 'Sesi praktik sangat bermanfaat',
    ratingComment: 'Banyak insight praktis soal efisiensi produksi dan pengendalian mutu harian.'
  },
  {
    email: 'dewi.wirausaha.bjb@example.com',
    username: 'dewi_wirausaha',
    fullName: 'Dewi Anggraini',
    phone: '081251001104',
    institution: 'Komunitas Wirausaha Muda BJB',
    businessName: 'Dewi Craft Banjarbaru',
    businessField: 'Kerajinan Tangan',
    attendanceStatus: ParticipantAttendanceStatus.REGISTERED,
    taskScore: 72,
    examScore: 70,
    practiceScore: 74,
    feedback: 'Sudah menyelesaikan tugas awal, perlu pendampingan pada penyusunan rencana usaha.',
    rating: 5,
    ratingTitle: 'Motivatif dan terstruktur',
    ratingComment:
      'Memberikan arahan yang jelas untuk mengembangkan usaha dari skala rumahan ke skala menengah.'
  }
]

export async function seedInstructorDiskopData(prisma: PrismaClient) {
  const instructorUser = await prisma.user.findUnique({
    where: { email: INSTRUCTOR_EMAIL },
    select: { id: true, fullName: true, email: true }
  })

  if (!instructorUser) {
    throw new Error(
      `Akun instruktur "${INSTRUCTOR_EMAIL}" belum ditemukan. Jalankan seedUsers terlebih dahulu.`
    )
  }

  const trainerProfile = await prisma.trainerProfile.findUnique({
    where: { userId: instructorUser.id },
    select: { id: true, userId: true, trainerCode: true }
  })

  if (!trainerProfile) {
    throw new Error(
      `TrainerProfile untuk "${INSTRUCTOR_EMAIL}" belum ditemukan. Jalankan seedUsers terlebih dahulu.`
    )
  }

  const adminActor = await prisma.user.findFirst({
    where: { isPrimaryAdmin: true },
    select: { id: true, fullName: true }
  })

  const actorId = adminActor?.id ?? instructorUser.id
  const actorName = adminActor?.fullName ?? instructorUser.fullName

  // 1. Kategori pelatihan
  const category = await prisma.trainingCategory.upsert({
    where: { slug: 'manajemen-usaha-umkm' },
    update: { isActive: true, deletedAt: null },
    create: {
      name: 'Manajemen Usaha & UMKM',
      slug: 'manajemen-usaha-umkm',
      description:
        'Penguatan kapasitas manajerial, produksi, dan tata kelola usaha bagi UMKM dan koperasi.',
      isActive: true,
      createdById: actorId
    }
  })

  // 2. Peserta dummy
  const participantRole = await prisma.role.findUnique({
    where: { name: 'PARTICIPANT' },
    select: { id: true }
  })

  const seededParticipants: Array<{
    userId: string
    fullName: string
    seed: DummyParticipantSeed
  }> = []

  for (let i = 0; i < DUMMY_PARTICIPANTS.length; i++) {
    const p = DUMMY_PARTICIPANTS[i]
    const user = await prisma.user.upsert({
      where: { email: p.email },
      update: {
        username: p.username,
        fullName: p.fullName,
        status: 'ACTIVE',
        isActive: true,
        deletedAt: null
      },
      create: {
        email: p.email,
        username: p.username,
        fullName: p.fullName,
        status: 'ACTIVE',
        isActive: true
      }
    })

    if (participantRole) {
      await prisma.userRole.upsert({
        where: {
          userId_roleId: {
            userId: user.id,
            roleId: participantRole.id
          }
        },
        update: {},
        create: {
          userId: user.id,
          roleId: participantRole.id,
          assignedById: actorId,
          note: 'Seed peserta pelatihan instruktur utama DISKOP'
        }
      })
    }

    await prisma.profile.upsert({
      where: { userId: user.id },
      update: {
        phone: p.phone,
        regencyName: 'Kota Banjarbaru',
        provinceName: 'Kalimantan Selatan'
      },
      create: {
        userId: user.id,
        phone: p.phone,
        regencyName: 'Kota Banjarbaru',
        provinceName: 'Kalimantan Selatan'
      }
    })

    await prisma.participantProfile.upsert({
      where: { userId: user.id },
      update: {
        institution: p.institution,
        businessName: p.businessName,
        businessField: p.businessField,
        batchLabel: 'Angkatan 2026',
        verificationStatus: 'VERIFIED',
        verifiedAt: new Date('2026-08-10T09:00:00.000Z')
      },
      create: {
        userId: user.id,
        participantCode: `PST-BJB-2026-0${i + 1}`,
        institution: p.institution,
        businessName: p.businessName,
        businessField: p.businessField,
        batchLabel: 'Angkatan 2026',
        verificationStatus: 'VERIFIED',
        verifiedAt: new Date('2026-08-10T09:00:00.000Z')
      }
    })

    seededParticipants.push({
      userId: user.id,
      fullName: p.fullName,
      seed: p
    })
  }

  // 3. Tiga pelatihan (COMPLETED, ONGOING, OPEN)
  const trainingsConfig = [
    {
      code: 'TRN-BJB-2026-01',
      slug: 'manajemen-produksi-dan-hpp-umkm-banjarbaru-2026',
      title: 'Manajemen Produksi & Perhitungan HPP UMKM',
      batchLabel: 'Batch 1 - 2026',
      shortDescription:
        'Pelatihan penyusunan standar proses produksi, pengendalian biaya bahan baku, dan perhitungan HPP yang akurat untuk UMKM.',
      description:
        'Program intensif bagi pelaku UMKM di Kota Banjarbaru untuk mengelola proses produksi harian, menghitung Harga Pokok Produksi (HPP), dan menetapkan margin usaha secara berkelanjutan.',
      status: TrainingStatus.COMPLETED,
      level: TrainingLevel.BEGINNER,
      method: TrainingMethod.OFFLINE,
      startDate: new Date('2026-08-18T01:00:00.000Z'),
      endDate: new Date('2026-08-20T09:00:00.000Z'),
      registrationOpen: false,
      quota: 25,
      passingScore: 75,
      isPublished: true,
      isFeatured: true,
      certificateEnabled: true,
      certificateNote: 'Diterbitkan setelah memenuhi kehadiran dan nilai kelulusan minimal 75.',
      role: TrainingInstructorRole.HEAD,
      isLead: true,
      roleNote: 'Instruktur Utama & Penyusun Modul Praktik',
      location: 'Aula DISKOP Kota Banjarbaru',
      sessions: [
        {
          sessionNumber: 1,
          title: 'Sesi 1: Evaluasi & Studi Kasus HPP',
          sessionDate: new Date('2026-08-20T01:30:00.000Z'),
          status: TrainingSessionStatus.COMPLETED,
          attendanceCode: null as string | null,
          attendanceOpenedAt: null as Date | null,
          attendanceDurationMin: null as number | null,
          attendanceClosedAt: new Date('2026-08-20T04:30:00.000Z'),
          recordAttendance: true
        }
      ]
    },
    {
      code: 'TRN-BJB-2026-02',
      slug: 'pengelolaan-keuangan-dan-operasional-usaha-berkelanjutan-2026',
      title: 'Pengelolaan Keuangan & Operasional Usaha Berkelanjutan',
      batchLabel: 'Batch 2 - 2026',
      shortDescription:
        'Pendampingan pencatatan arus kas, pemisahan keuangan pribadi dan usaha, serta evaluasi operasional bulanan.',
      description:
        'Pelatihan berjalan untuk memperkuat ketahanan finansial dan efisiensi operasional usaha kecil serta koperasi di Banjarbaru.',
      status: TrainingStatus.ONGOING,
      level: TrainingLevel.INTERMEDIATE,
      method: TrainingMethod.HYBRID,
      startDate: new Date('2026-11-24T01:00:00.000Z'),
      endDate: new Date('2026-12-05T09:00:00.000Z'),
      registrationOpen: false,
      quota: 25,
      passingScore: 75,
      isPublished: true,
      isFeatured: false,
      certificateEnabled: true,
      certificateNote: 'Sertifikat diterbitkan setelah seluruh sesi dan evaluasi akhir selesai.',
      role: TrainingInstructorRole.HEAD,
      isLead: true,
      roleNote: 'Instruktur Utama Kelas',
      location: 'Ruang Pelatihan DISKOP & Zoom Hybrid',
      // 2 SESI CONTOH: Sesi 1 sudah dibuka (ONGOING), Sesi 2 masih belum dibuka (SCHEDULED)
      sessions: [
        {
          sessionNumber: 1,
          title: 'Pencatatan Arus Kas & Pemisahan Dana',
          sessionDate: new Date('2026-12-02T09:00:00.000Z'),
          status: TrainingSessionStatus.ONGOING,
          attendanceCode: 'S1-KAS2026',
          attendanceOpenedAt: new Date('2026-12-02T09:00:00.000Z'),
          attendanceDurationMin: 45,
          attendanceClosedAt: null as Date | null,
          recordAttendance: true
        },
        {
          sessionNumber: 2,
          title: 'Evaluasi Operasional & Proyeksi Bulanan',
          sessionDate: new Date('2026-12-04T01:30:00.000Z'),
          status: TrainingSessionStatus.SCHEDULED,
          attendanceCode: null as string | null,
          attendanceOpenedAt: null as Date | null,
          attendanceDurationMin: null as number | null,
          attendanceClosedAt: null as Date | null,
          recordAttendance: false
        }
      ]
    },
    {
      code: 'TRN-BJB-2026-03',
      slug: 'strategi-pengembangan-usaha-dan-siap-akses-pembiayaan-2026',
      title: 'Strategi Pengembangan Usaha & Kesiapan Pembiayaan',
      batchLabel: 'Batch 3 - 2026',
      shortDescription:
        'Persiapan rencana bisnis, proyeksi usaha, dan tata kelola dokumen pendukung bagi pelaku usaha.',
      description:
        'Program pelatihan yang sedang membuka pendaftaran untuk membantu UMKM menyiapkan rencana pengembangan usaha terukur.',
      status: TrainingStatus.OPEN,
      level: TrainingLevel.BEGINNER,
      method: TrainingMethod.OFFLINE,
      startDate: new Date('2026-12-15T01:00:00.000Z'),
      endDate: new Date('2026-12-17T09:00:00.000Z'),
      registrationOpen: true,
      quota: 30,
      passingScore: 75,
      isPublished: true,
      isFeatured: false,
      certificateEnabled: true,
      certificateNote: 'Sertifikat keikutsertaan bagi peserta yang tuntas mengikuti pelatihan.',
      role: TrainingInstructorRole.INSTRUCTOR,
      isLead: false,
      roleNote: 'Instruktur Pendamping Materi Bisnis',
      location: 'Balai Pelatihan DISKOP Banjarbaru',
      sessions: [
        {
          sessionNumber: 1,
          title: 'Pemetaan Model & Rencana Usaha',
          sessionDate: new Date('2026-12-15T01:30:00.000Z'),
          status: TrainingSessionStatus.SCHEDULED,
          attendanceCode: null as string | null,
          attendanceOpenedAt: null as Date | null,
          attendanceDurationMin: null as number | null,
          attendanceClosedAt: null as Date | null,
          recordAttendance: false
        }
      ]
    }
  ]

  const createdTrainings: Array<{
    id: string
    code: string
    title: string
    status: TrainingStatus
  }> = []

  for (const cfg of trainingsConfig) {
    const training = await prisma.training.upsert({
      where: { code: cfg.code },
      update: {
        title: cfg.title,
        batchLabel: cfg.batchLabel,
        shortDescription: cfg.shortDescription,
        description: cfg.description,
        categoryId: category.id,
        level: cfg.level,
        method: cfg.method,
        status: cfg.status,
        startDate: cfg.startDate,
        endDate: cfg.endDate,
        registrationOpen: cfg.registrationOpen,
        quota: cfg.quota,
        passingScore: cfg.passingScore,
        isPublished: cfg.isPublished,
        isFeatured: cfg.isFeatured,
        certificateEnabled: cfg.certificateEnabled,
        certificateNote: cfg.certificateNote,
        updatedById: actorId,
        deletedAt: null
      },
      create: {
        code: cfg.code,
        slug: cfg.slug,
        title: cfg.title,
        batchLabel: cfg.batchLabel,
        shortDescription: cfg.shortDescription,
        description: cfg.description,
        categoryId: category.id,
        level: cfg.level,
        method: cfg.method,
        status: cfg.status,
        startDate: cfg.startDate,
        endDate: cfg.endDate,
        registrationOpen: cfg.registrationOpen,
        quota: cfg.quota,
        passingScore: cfg.passingScore,
        isPublished: cfg.isPublished,
        isFeatured: cfg.isFeatured,
        certificateEnabled: cfg.certificateEnabled,
        certificateNote: cfg.certificateNote,
        createdById: actorId,
        updatedById: actorId
      }
    })

    await prisma.trainingInstructor.upsert({
      where: {
        trainingId_trainerProfileId: {
          trainingId: training.id,
          trainerProfileId: trainerProfile.id
        }
      },
      update: {
        role: cfg.role,
        isLead: cfg.isLead,
        roleNote: cfg.roleNote,
        assignedById: actorId
      },
      create: {
        trainingId: training.id,
        trainerProfileId: trainerProfile.id,
        role: cfg.role,
        isLead: cfg.isLead,
        roleNote: cfg.roleNote,
        assignedById: actorId
      }
    })

    // Daftarkan peserta terlebih dahulu agar relasi TrainingParticipant siap
    const assignedParticipants =
      cfg.status === TrainingStatus.OPEN
        ? []
        : cfg.status === TrainingStatus.COMPLETED
          ? seededParticipants
          : seededParticipants.slice(0, 3)

    const participantRecords: Array<{
      id: string
      userId: string
      seed: DummyParticipantSeed
    }> = []

    for (const p of assignedParticipants) {
      const tp = await prisma.trainingParticipant.upsert({
        where: {
          trainingId_userId: {
            trainingId: training.id,
            userId: p.userId
          }
        },
        update: {
          attendanceStatus:
            cfg.status === TrainingStatus.COMPLETED
              ? p.seed.attendanceStatus
              : ParticipantAttendanceStatus.ATTENDED
        },
        create: {
          trainingId: training.id,
          userId: p.userId,
          attendanceStatus:
            cfg.status === TrainingStatus.COMPLETED
              ? p.seed.attendanceStatus
              : ParticipantAttendanceStatus.ATTENDED
        }
      })

      participantRecords.push({
        id: tp.id,
        userId: p.userId,
        seed: p.seed
      })
    }

    // Seed setiap sesi pada pelatihan
    for (const sCfg of cfg.sessions) {
      let session = await prisma.trainingSession.findFirst({
        where: { trainingId: training.id, sessionNumber: sCfg.sessionNumber },
        select: { id: true }
      })

      if (!session) {
        session = await prisma.trainingSession.create({
          data: {
            trainingId: training.id,
            sessionNumber: sCfg.sessionNumber,
            title: sCfg.title,
            description: `Sesi pembelajaran yang diampu oleh ${instructorUser.fullName}.`,
            sessionDate: sCfg.sessionDate,
            location: cfg.location,
            status: sCfg.status,
            attendanceCode: sCfg.attendanceCode,
            attendanceOpenedAt: sCfg.attendanceOpenedAt,
            attendanceDurationMin: sCfg.attendanceDurationMin,
            attendanceClosedAt: sCfg.attendanceClosedAt,
            attendanceOpenedById: sCfg.attendanceOpenedAt ? instructorUser.id : null
          },
          select: { id: true }
        })
      } else {
        await prisma.trainingSession.update({
          where: { id: session.id },
          data: {
            title: sCfg.title,
            sessionDate: sCfg.sessionDate,
            location: cfg.location,
            status: sCfg.status,
            attendanceCode: sCfg.attendanceCode,
            attendanceOpenedAt: sCfg.attendanceOpenedAt,
            attendanceDurationMin: sCfg.attendanceDurationMin,
            attendanceClosedAt: sCfg.attendanceClosedAt,
            attendanceOpenedById: sCfg.attendanceOpenedAt ? instructorUser.id : null
          }
        })
      }

      const existingMaterial = await prisma.trainingMaterial.findFirst({
        where: { sessionId: session.id, order: 1 },
        select: { id: true }
      })

      if (!existingMaterial) {
        await prisma.trainingMaterial.create({
          data: {
            sessionId: session.id,
            order: 1,
            type: TrainingMaterialType.TOPIC,
            title: `${sCfg.title} - Modul Inti`,
            description: 'Materi inti, lembar kerja praktik, dan evaluasi singkat peserta.',
            instructorName: instructorUser.fullName,
            instructorId: trainerProfile.id,
            startTime: '08:30',
            endTime: '11:30',
            durationMinutes: 180
          }
        })
      }

      // Hanya catat absensi jika sesi sudah dibuka (ONGOING / COMPLETED)
      if (sCfg.recordAttendance && sCfg.status !== TrainingSessionStatus.SCHEDULED) {
        for (let idx = 0; idx < participantRecords.length; idx++) {
          const tp = participantRecords[idx]
          const attendanceVal =
            cfg.status === TrainingStatus.COMPLETED
              ? tp.seed.attendanceStatus === ParticipantAttendanceStatus.COMPLETED
                ? SessionAttendanceStatus.PRESENT
                : SessionAttendanceStatus.LATE
              : idx === 1
                ? SessionAttendanceStatus.LATE
                : SessionAttendanceStatus.PRESENT

          const checkInMethod =
            idx === 0
              ? AttendanceCheckInMethod.QR_CODE
              : idx === 1
                ? AttendanceCheckInMethod.SELF_CHECKIN
                : AttendanceCheckInMethod.MANUAL_TRAINER

          await prisma.sessionAttendance.upsert({
            where: {
              sessionId_participantId: {
                sessionId: session.id,
                participantId: tp.id
              }
            },
            update: {
              status: attendanceVal,
              method: checkInMethod,
              checkInAt: sCfg.sessionDate,
              recordedById: instructorUser.id
            },
            create: {
              sessionId: session.id,
              participantId: tp.id,
              status: attendanceVal,
              method: checkInMethod,
              checkInAt: sCfg.sessionDate,
              notes: 'Tercatat pada sesi aktif',
              recordedById: instructorUser.id
            }
          })
        }
      } else {
        // Sesi masih SCHEDULED (belum dibuka): pastikan belum ada absensi tercatat
        await prisma.sessionAttendance.deleteMany({
          where: { sessionId: session.id }
        })
      }
    }

    // Penilaian & sertifikat untuk pelatihan non-OPEN
    if (cfg.status !== TrainingStatus.OPEN) {
      for (const tp of participantRecords) {
        const finalScoreNum = Number(
          (
            tp.seed.taskScore * 0.3 +
            tp.seed.examScore * 0.3 +
            tp.seed.practiceScore * 0.4
          ).toFixed(2)
        )
        const isPassed = finalScoreNum >= cfg.passingScore
        const gradeLabel =
          finalScoreNum >= 85
            ? 'A'
            : finalScoreNum >= 75
              ? 'B'
              : finalScoreNum >= 65
                ? 'C'
                : 'D'

        const assessment = await prisma.trainingAssessment.upsert({
          where: {
            trainingId_participantId: {
              trainingId: training.id,
              participantId: tp.id
            }
          },
          update: {
            attendanceScore: 95,
            taskScore: tp.seed.taskScore,
            examScore: tp.seed.examScore,
            practiceScore: tp.seed.practiceScore,
            finalScore: finalScoreNum,
            gradeLabel,
            isPassed,
            status:
              cfg.status === TrainingStatus.COMPLETED
                ? isPassed
                  ? AssessmentStatus.PASSED
                  : AssessmentStatus.REMEDIAL
                : AssessmentStatus.SUBMITTED,
            feedback: tp.seed.feedback,
            gradedById: instructorUser.id,
            gradedAt: cfg.endDate
          },
          create: {
            trainingId: training.id,
            participantId: tp.id,
            attendanceScore: 95,
            taskScore: tp.seed.taskScore,
            examScore: tp.seed.examScore,
            practiceScore: tp.seed.practiceScore,
            finalScore: finalScoreNum,
            gradeLabel,
            isPassed,
            status:
              cfg.status === TrainingStatus.COMPLETED
                ? isPassed
                  ? AssessmentStatus.PASSED
                  : AssessmentStatus.REMEDIAL
                : AssessmentStatus.SUBMITTED,
            feedback: tp.seed.feedback,
            gradedById: instructorUser.id,
            gradedAt: cfg.endDate
          }
        })

        if (cfg.status === TrainingStatus.COMPLETED && isPassed) {
          await prisma.trainingCertificate.upsert({
            where: {
              trainingId_participantId: {
                trainingId: training.id,
                participantId: tp.id
              }
            },
            update: {
              assessmentId: assessment.id,
              status: CertificateStatus.ISSUED,
              issuedById: instructorUser.id
            },
            create: {
              certificateNumber: `CERT-${cfg.code}-${tp.seed.username.toUpperCase()}`,
              trainingId: training.id,
              participantId: tp.id,
              assessmentId: assessment.id,
              status: CertificateStatus.ISSUED,
              issuedAt: cfg.endDate,
              issuedById: instructorUser.id,
              metadata: {
                instructorName: instructorUser.fullName,
                finalScore: finalScoreNum,
                gradeLabel
              }
            }
          })
        }
      }
    }

    // Riwayat pelatihan
    const historyTag = `[SEED-${cfg.code}]`
    const existingHistory = await prisma.trainingHistory.findFirst({
      where: {
        trainingId: training.id,
        notes: historyTag
      },
      select: { id: true }
    })

    if (!existingHistory) {
      await prisma.trainingHistory.createMany({
        data: [
          {
            trainingId: training.id,
            action: TrainingHistoryAction.INSTRUCTOR_ASSIGNED,
            newValue: {
              trainerProfileId: trainerProfile.id,
              instructorName: instructorUser.fullName,
              role: cfg.role,
              isLead: cfg.isLead
            },
            description: `${instructorUser.fullName} ditugaskan sebagai instruktur pada pelatihan "${cfg.title}".`,
            notes: historyTag,
            changedById: actorId,
            changedByName: actorName,
            changedAt: cfg.startDate
          },
          ...(cfg.status !== TrainingStatus.OPEN
            ? [
              {
                trainingId: training.id,
                action: TrainingHistoryAction.ASSESSMENT_GRADED,
                newValue: {
                  trainingStatus: cfg.status,
                  gradedBy: instructorUser.fullName
                },
                description: `Evaluasi dan penilaian peserta pada "${cfg.title}" diperbarui oleh ${instructorUser.fullName}.`,
                notes: historyTag,
                changedById: instructorUser.id,
                changedByName: instructorUser.fullName,
                changedAt: cfg.endDate
              }
            ]
            : []),
          ...(cfg.status === TrainingStatus.COMPLETED
            ? [
              {
                trainingId: training.id,
                action: TrainingHistoryAction.STATUS_CHANGED,
                previousValue: { status: TrainingStatus.ONGOING },
                newValue: { status: TrainingStatus.COMPLETED },
                description: `Pelatihan "${cfg.title}" telah selesai dilaksanakan beserta rekap evaluasi peserta.`,
                notes: historyTag,
                changedById: actorId,
                changedByName: actorName,
                changedAt: cfg.endDate
              }
            ]
            : [])
        ]
      })
    }

    createdTrainings.push({
      id: training.id,
      code: cfg.code,
      title: cfg.title,
      status: cfg.status
    })
  }

  // 4. Rating & evaluasi instruktur dari peserta pada pelatihan COMPLETED
  const completedTraining = createdTrainings.find(t => t.status === TrainingStatus.COMPLETED)

  if (completedTraining) {
    for (const p of seededParticipants) {
      const existingRating = await prisma.trainerRating.findFirst({
        where: {
          trainerProfileId: trainerProfile.id,
          trainingId: completedTraining.id,
          reviewerId: p.userId
        },
        select: { id: true }
      })

      if (!existingRating) {
        await prisma.trainerRating.create({
          data: {
            trainerProfileId: trainerProfile.id,
            reviewerId: p.userId,
            evaluatorSource: EvaluatorSource.PARTICIPANT,
            trainingId: completedTraining.id,
            rating: p.seed.rating,
            title: p.seed.ratingTitle,
            comment: p.seed.ratingComment,
            isVisible: true
          }
        })
      }
    }
  }

  // 5. Hitung ulang statistik ringkas pada TrainerProfile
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
      totalTrainings: createdTrainings.length,
      totalParticipants: distinctParticipants.length
    }
  })

  console.log(
    `✅ Seeded instructor DISKOP data (${instructorUser.email}): ${createdTrainings.length} trainings, ${seededParticipants.length} participants, ${totalReviews} ratings`
  )
}
