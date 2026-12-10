import { NextRequest, NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import { mapParticipantToAssessment } from '@/libs/assessment-mapper'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl
    const trainingIdParam = searchParams.get('trainingId')
    const statusParam = searchParams.get('status')
    const searchParam = searchParams.get('search')?.trim().toLowerCase()

    const participants = await prisma.trainingParticipant.findMany({
      where: {
        training: {
          deletedAt: null
        }
      },
      include: {
        user: {
          include: {
            participantProfile: true
          }
        },
        training: {
          include: {
            sessions: {
              select: { id: true }
            },
            instructors: {
              include: {
                trainerProfile: {
                  include: {
                    user: {
                      select: { fullName: true }
                    }
                  }
                }
              }
            }
          }
        },
        sessionAttendances: {
          select: {
            status: true
          }
        },
        assessments: {
          include: {
            gradedBy: {
              select: { fullName: true }
            }
          },
          take: 1
        }
      },
      orderBy: { updatedAt: 'desc' }
    })

    const allMapped = participants.map(p => {
      const totalSessions = p.training?.sessions?.length ?? 0
      const attendedCount = (p.sessionAttendances ?? []).filter(
        a => a.status === 'PRESENT' || a.status === 'LATE'
      ).length
      const computedAttendance =
        totalSessions > 0
          ? Math.round((attendedCount / totalSessions) * 100)
          : null

      return mapParticipantToAssessment({
        participant: p,
        assessment: p.assessments?.[0] ?? null,
        attendanceScore: computedAttendance
      })
    })

    const stats = {
      totalTrainings: new Set(allMapped.map(m => m.training.trainingId)).size,
      totalParticipants: allMapped.length,
      pendingCount: allMapped.filter(m => m.status === 'pending').length,
      assessedCount: allMapped.filter(m => m.status !== 'pending').length
    }

    let filtered = allMapped

    if (trainingIdParam && trainingIdParam !== 'all') {
      filtered = filtered.filter(
        m => m.training.trainingId === trainingIdParam
      )
    }

    if (statusParam && statusParam !== 'all') {
      filtered = filtered.filter(m => m.status === statusParam)
    }

    if (searchParam) {
      filtered = filtered.filter(m => {
        const text = [
          m.participant.fullName,
          m.participant.email,
          m.participant.institution,
          m.participant.participantCode,
          m.training.trainingName,
          m.trainerName
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return text.includes(searchParam)
      })
    }

    return NextResponse.json({
      data: {
        items: filtered,
        stats
      }
    })
  } catch (error) {
    console.error('[GET /api/assessments]', error)
    return NextResponse.json(
      { message: 'Gagal mengambil data penilaian dari database.' },
      { status: 500 }
    )
  }
}
