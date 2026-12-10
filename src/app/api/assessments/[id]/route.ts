import { NextRequest, NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import { mapParticipantToAssessment } from '@/libs/assessment-mapper'

type RouteContext = {
  params: Promise<{ id: string }>
}

function computeGrade(score: number): string {
  if (score >= 85) return 'A'
  if (score >= 75) return 'B'
  if (score >= 60) return 'C'
  return 'D'
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params
    const body = await req.json().catch(() => ({}))

    // id bisa berupa assessment.id atau trainingParticipant.id
    let existingAssessment = await prisma.trainingAssessment.findUnique({
      where: { id }
    })

    let participantId = existingAssessment?.participantId ?? null
    let trainingId = existingAssessment?.trainingId ?? null

    if (!existingAssessment) {
      const participant = await prisma.trainingParticipant.findUnique({
        where: { id },
        include: {
          assessments: { take: 1 }
        }
      })

      if (!participant) {
        return NextResponse.json(
          { message: 'Data penilaian peserta tidak ditemukan.' },
          { status: 404 }
        )
      }

      participantId = participant.id
      trainingId = participant.trainingId
      existingAssessment = participant.assessments?.[0] ?? null
    }

    const participantRecord = await prisma.trainingParticipant.findUnique({
      where: { id: participantId! },
      include: {
        user: {
          include: {
            participantProfile: true
          }
        },
        training: {
          include: {
            sessions: { select: { id: true } },
            instructors: {
              include: {
                trainerProfile: {
                  include: {
                    user: { select: { fullName: true } }
                  }
                }
              }
            }
          }
        },
        sessionAttendances: { select: { status: true } }
      }
    })

    if (!participantRecord) {
      return NextResponse.json(
        { message: 'Peserta pelatihan tidak ditemukan.' },
        { status: 404 }
      )
    }

    const totalSessions = participantRecord.training?.sessions?.length ?? 0
    const attendedCount = (participantRecord.sessionAttendances ?? []).filter(
      a => a.status === 'PRESENT' || a.status === 'LATE'
    ).length
    const fallbackAttendance =
      totalSessions > 0
        ? Math.round((attendedCount / totalSessions) * 100)
        : null

    let attendanceScore: number | null =
      existingAssessment?.attendanceScore !== null &&
      existingAssessment?.attendanceScore !== undefined
        ? Number(existingAssessment.attendanceScore)
        : fallbackAttendance

    let examScore: number | null =
      existingAssessment?.examScore !== null &&
      existingAssessment?.examScore !== undefined
        ? Number(existingAssessment.examScore)
        : null

    let practiceScore: number | null =
      existingAssessment?.practiceScore !== null &&
      existingAssessment?.practiceScore !== undefined
        ? Number(existingAssessment.practiceScore)
        : null

    if (typeof body?.score === 'number' && !Number.isNaN(body.score)) {
      const clampedScore = Math.max(0, Math.min(100, Math.round(body.score)))
      const compIdStr = String(body?.componentId ?? '')

      if (compIdStr.endsWith('-attendance') || body?.type === 'attendance') {
        attendanceScore = clampedScore
      } else if (compIdStr.endsWith('-theory') || body?.type === 'theory') {
        examScore = clampedScore
      } else if (
        compIdStr.endsWith('-practical') ||
        body?.type === 'practical'
      ) {
        practiceScore = clampedScore
      }
    }

    const scores = [attendanceScore, examScore, practiceScore]
    const allFilled = scores.every(
      (s): s is number => s !== null && s !== undefined
    )
    const passingScore = Number(participantRecord.training?.passingScore ?? 75)

    const finalScore = allFilled
      ? Math.round((scores[0]! + scores[1]! + scores[2]!) / 3)
      : null

    const gradeLabel = finalScore !== null ? computeGrade(finalScore) : null
    const isPassed = finalScore !== null ? finalScore >= passingScore : false
    const nextStatus =
      finalScore === null ? 'DRAFT' : isPassed ? 'PASSED' : 'FAILED'

    const feedback =
      typeof body?.adminNotes === 'string'
        ? body.adminNotes
        : typeof body?.feedback === 'string'
          ? body.feedback
          : (existingAssessment?.feedback ?? null)

    const savedAssessment = existingAssessment
      ? await prisma.trainingAssessment.update({
        where: { id: existingAssessment.id },
        data: {
          attendanceScore,
          examScore,
          practiceScore,
          finalScore,
          gradeLabel,
          isPassed,
          status: nextStatus,
          feedback,
          gradedAt: new Date()
        },
        include: {
          gradedBy: { select: { fullName: true } }
        }
      })
      : await prisma.trainingAssessment.create({
        data: {
          trainingId: trainingId!,
          participantId: participantId!,
          attendanceScore,
          examScore,
          practiceScore,
          finalScore,
          gradeLabel,
          isPassed,
          status: nextStatus,
          feedback,
          gradedAt: new Date()
        },
        include: {
          gradedBy: { select: { fullName: true } }
        }
      })

    return NextResponse.json({
      data: mapParticipantToAssessment({
        participant: participantRecord,
        assessment: savedAssessment,
        attendanceScore: fallbackAttendance
      })
    })
  } catch (error) {
    console.error('[PATCH /api/assessments/[id]]', error)
    return NextResponse.json(
      { message: 'Gagal memperbarui data penilaian.' },
      { status: 500 }
    )
  }
}
