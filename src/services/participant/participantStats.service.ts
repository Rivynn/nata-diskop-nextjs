import {
  AssessmentStatus,
  CertificateStatus,
  ParticipantAttendanceStatus,
  TrainingStatus
} from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'

export type ParticipantStatsDTO = {
  total: number
  inProgress: number
  passed: number
  failed: number
  certificatesIssued: number
  averageScore: number | null
}

export const ParticipantStatsService = {
  async getByUserId(userId: string): Promise<ParticipantStatsDTO> {
    const rows = await prisma.trainingParticipant.findMany({
      where: {
        userId,
        training: { deletedAt: null }
      },
      select: {
        id: true,
        attendanceStatus: true,
        training: {
          select: {
            status: true
          }
        },
        assessments: {
          orderBy: { updatedAt: 'desc' },
          take: 1,
          select: {
            finalScore: true,
            isPassed: true,
            status: true
          }
        },
        certificates: {
          orderBy: { issuedAt: 'desc' },
          take: 1,
          select: {
            status: true
          }
        }
      }
    })

    let inProgress = 0
    let passed = 0
    let failed = 0
    let certificatesIssued = 0
    let scoreSum = 0
    let scoreCount = 0

    for (const row of rows) {
      const latestAssessment = row.assessments[0] ?? null
      const latestCert = row.certificates[0] ?? null

      if (latestCert?.status === CertificateStatus.ISSUED) {
        certificatesIssued += 1
      }

      if (latestAssessment?.finalScore !== null && latestAssessment?.finalScore !== undefined) {
        const numericScore = Number(latestAssessment.finalScore)
        if (Number.isFinite(numericScore)) {
          scoreSum += numericScore
          scoreCount += 1
        }
      }

      const isRowPassed =
        latestAssessment?.isPassed === true ||
        latestAssessment?.status === AssessmentStatus.PASSED ||
        (row.attendanceStatus === ParticipantAttendanceStatus.COMPLETED &&
          latestAssessment?.isPassed !== false &&
          latestAssessment?.status !== AssessmentStatus.FAILED)

      const isRowFailed =
        !isRowPassed &&
        (latestAssessment?.isPassed === false ||
          latestAssessment?.status === AssessmentStatus.FAILED ||
          row.attendanceStatus === ParticipantAttendanceStatus.CANCELLED ||
          row.training.status === TrainingStatus.CANCELLED)

      if (isRowPassed) {
        passed += 1
      } else if (isRowFailed) {
        failed += 1
      } else {
        inProgress += 1
      }
    }

    const averageScore =
      scoreCount > 0 ? Number((scoreSum / scoreCount).toFixed(1)) : null

    return {
      total: rows.length,
      inProgress,
      passed,
      failed,
      certificatesIssued,
      averageScore
    }
  }
}
