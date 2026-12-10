import {
  AssessmentStatus,
  TrainingHistoryAction,
  type PrismaClient
} from '@/generated/prisma/client'

type GradeRangeSeed = {
  id?: string
  label: string
  min: number
  max: number
}

const DEFAULT_GRADE_RANGES: GradeRangeSeed[] = [
  { id: 'A', label: 'A', min: 85, max: 100 },
  { id: 'B+', label: 'B+', min: 80, max: 84 },
  { id: 'B', label: 'B', min: 75, max: 79 },
  { id: 'C+', label: 'C+', min: 70, max: 74 },
  { id: 'C', label: 'C', min: 60, max: 69 },
  { id: 'D', label: 'D', min: 50, max: 59 },
  { id: 'E', label: 'E', min: 0, max: 49 }
]

const round2 = (num: number) => Math.round(num * 100) / 100

const resolveGradeLabel = (score: number, rawRanges: unknown): string => {
  const ranges =
    Array.isArray(rawRanges) && rawRanges.length > 0
      ? (rawRanges as GradeRangeSeed[])
      : DEFAULT_GRADE_RANGES

  const matched = ranges.find(
    r => score >= Number(r.min) && score <= Number(r.max)
  )
  if (matched) return matched.label

  if (score >= 85) return 'A'
  if (score >= 80) return 'B+'
  if (score >= 75) return 'B'
  if (score >= 70) return 'C+'
  if (score >= 60) return 'C'
  if (score >= 50) return 'D'
  return 'E'
}

export async function seedAssessments(
  prisma: PrismaClient,
  adminUserId?: string
) {
  const actorId = adminUserId ?? null
  const actor = actorId
    ? await prisma.user.findUnique({
      where: { id: actorId },
      select: { fullName: true }
    })
    : null
  const actorName = actor?.fullName ?? 'System Seeder'

  const trainings = await prisma.training.findMany({
    where: {
      deletedAt: null,
      assessmentEnabled: true
    },
    include: {
      sessions: {
        select: { id: true }
      },
      instructors: {
        select: {
          isLead: true,
          trainerProfile: {
            select: { userId: true }
          }
        }
      },
      participants: {
        include: {
          sessionAttendances: {
            select: { status: true }
          }
        }
      }
    }
  })

  if (trainings.length === 0) {
    console.log('⚠️ Skipped assessment seeding: no active trainings with assessmentEnabled.')
    return
  }

  let totalAssessments = 0

  for (const training of trainings) {
    if (training.participants.length === 0) continue

    const leadInstructorUserId =
      training.instructors.find(i => i.isLead)?.trainerProfile?.userId ??
      training.instructors[0]?.trainerProfile?.userId ??
      actorId

    const totalSessions = training.sessions.length
    const passingScore = training.passingScore ?? 75
    const now = new Date()

    for (let i = 0; i < training.participants.length; i++) {
      const participant = training.participants[i]

      // Skor kehadiran berdasarkan SessionAttendance jika sesi tersedia
      let attendanceScore = 85
      if (totalSessions > 0) {
        const presentOrLate = participant.sessionAttendances.filter(
          a => a.status === 'PRESENT' || a.status === 'LATE'
        ).length
        const excused = participant.sessionAttendances.filter(
          a => a.status === 'EXCUSED'
        ).length

        attendanceScore = round2(
          ((presentOrLate + excused * 0.5) / totalSessions) * 100
        )
      }

      // Variasi profil penilaian peserta
      const mod = i % 5
      let taskScore = 82
      let examScore = 80
      let practiceScore = 85
      let status: AssessmentStatus = AssessmentStatus.PASSED
      let feedback = 'Memenuhi kriteria penilaian pelatihan dengan baik.'

      if (mod === 0) {
        taskScore = 92
        examScore = 90
        practiceScore = 94
        status = AssessmentStatus.PASSED
        feedback = 'Performa sangat baik pada tugas, ujian, dan praktik.'
      } else if (mod === 1) {
        taskScore = 78
        examScore = 76
        practiceScore = 80
        status = AssessmentStatus.PASSED
        feedback = 'Lulus penilaian dengan hasil memadai.'
      } else if (mod === 2) {
        taskScore = 66
        examScore = 62
        practiceScore = 68
        status = AssessmentStatus.REMEDIAL
        feedback = 'Nilai belum mencapai KKM, dijadwalkan untuk remedial.'
      } else if (mod === 3) {
        taskScore = 52
        examScore = 48
        practiceScore = 55
        status = AssessmentStatus.FAILED
        feedback = 'Tidak lulus evaluasi akhir pelatihan.'
      } else {
        taskScore = 75
        examScore = 0
        practiceScore = 0
        status = AssessmentStatus.DRAFT
        feedback = 'Draf penilaian, menunggu input nilai ujian dan praktik.'
      }

      // Bobot: Kehadiran 20%, Tugas 25%, Ujian 25%, Praktik 30%
      const finalScore = round2(
        attendanceScore * 0.2 +
        taskScore * 0.25 +
        examScore * 0.25 +
        practiceScore * 0.3
      )

      const isPassed =
        status !== AssessmentStatus.DRAFT &&
        status !== AssessmentStatus.FAILED &&
        finalScore >= passingScore

      const resolvedStatus: AssessmentStatus =
        status === AssessmentStatus.DRAFT
          ? AssessmentStatus.DRAFT
          : isPassed
            ? AssessmentStatus.PASSED
            : status === AssessmentStatus.REMEDIAL
              ? AssessmentStatus.REMEDIAL
              : AssessmentStatus.FAILED

      const gradeLabel = resolveGradeLabel(finalScore, training.gradeRanges)
      const gradedAt = resolvedStatus === AssessmentStatus.DRAFT ? null : now

      await prisma.trainingAssessment.upsert({
        where: {
          trainingId_participantId: {
            trainingId: training.id,
            participantId: participant.id
          }
        },
        update: {
          attendanceScore,
          taskScore,
          examScore,
          practiceScore,
          finalScore,
          gradeLabel,
          isPassed,
          status: resolvedStatus,
          feedback,
          gradedById: resolvedStatus === AssessmentStatus.DRAFT ? null : leadInstructorUserId,
          gradedAt
        },
        create: {
          trainingId: training.id,
          participantId: participant.id,
          attendanceScore,
          taskScore,
          examScore,
          practiceScore,
          finalScore,
          gradeLabel,
          isPassed,
          status: resolvedStatus,
          feedback,
          gradedById: resolvedStatus === AssessmentStatus.DRAFT ? null : leadInstructorUserId,
          gradedAt
        }
      })

      totalAssessments++
    }

    await prisma.trainingHistory.create({
      data: {
        trainingId: training.id,
        action: TrainingHistoryAction.ASSESSMENT_GRADED,
        newValue: {
          trainingCode: training.code,
          participantsCount: training.participants.length
        },
        description: `Seed penilaian peserta untuk pelatihan ${training.code} (${training.title})`,
        changedById: actorId,
        changedByName: actorName
      }
    })
  }

  console.log(`✅ Seeded ${totalAssessments} training assessments`)
}
