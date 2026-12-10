import crypto from 'crypto'

import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

import { TrainingHistoryAction } from '@/generated/prisma/client'

import {
  getAuthenticatedSession,
  SessionAuthError
} from '@/libs/auth-session'
import { prisma } from '@/libs/prisma'

const existingUserSchema = z.object({
  mode: z.literal('existing').optional(),
  userId: z.string().trim().min(1, 'Pilih pengguna dari database terlebih dahulu.'),
  institution: z.string().trim().optional(),
  notes: z.string().trim().optional()
})

const createUserSchema = z.object({
  mode: z.literal('create').optional(),
  fullName: z.string().trim().min(1, 'Nama lengkap wajib diisi.'),
  email: z.string().trim().email('Format email tidak valid.'),
  phone: z.string().trim().optional(),
  password: z.string().optional(),
  institution: z.string().trim().optional(),
  notes: z.string().trim().optional()
})

const resolveTraining = async (idOrSlug: string) => {
  return prisma.training.findFirst({
    where: {
      deletedAt: null,
      OR: [{ id: idOrSlug }, { slug: idOrSlug }, { publicId: idOrSlug }]
    },
    select: {
      id: true,
      title: true,
      quota: true,
      _count: { select: { participants: true } }
    }
  })
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthenticatedSession(req)
    if (!session?.userId) {
      throw new SessionAuthError('Sesi berakhir. Silakan masuk kembali.', 401)
    }

    const { id } = await context.params
    const training = await resolveTraining(id)

    if (!training) {
      return NextResponse.json(
        { success: false, message: 'Pelatihan tidak ditemukan.' },
        { status: 404 }
      )
    }

    const q = req.nextUrl.searchParams.get('q')?.trim() || ''

    const enrolled = await prisma.trainingParticipant.findMany({
      where: { trainingId: training.id },
      select: { userId: true }
    })
    const enrolledIds = enrolled.map(e => e.userId)

    const users = await prisma.user.findMany({
      where: {
        deletedAt: null,
        isActive: true,
        ...(enrolledIds.length > 0 ? { id: { notIn: enrolledIds } } : {}),
        ...(q
          ? {
              OR: [
                { fullName: { contains: q } },
                { email: { contains: q } },
                { username: { contains: q } },
                {
                  participantProfile: {
                    is: {
                      OR: [
                        { participantCode: { contains: q } },
                        { institution: { contains: q } },
                        { businessName: { contains: q } },
                        { companyName: { contains: q } }
                      ]
                    }
                  }
                }
              ]
            }
          : {})
      },
      orderBy: [{ fullName: 'asc' }],
      take: 40,
      select: {
        id: true,
        fullName: true,
        email: true,
        username: true,
        profile: {
          select: {
            phone: true,
            avatarUrl: true
          }
        },
        participantProfile: {
          select: {
            participantCode: true,
            institution: true,
            businessName: true,
            companyName: true,
            occupation: true
          }
        },
        roles: {
          select: {
            role: { select: { name: true } }
          }
        }
      }
    })

    const data = users.map(u => {
      const partProf = u.participantProfile
      const inst =
        partProf?.businessName ??
        partProf?.companyName ??
        partProf?.institution ??
        partProf?.occupation ??
        ''

      return {
        id: u.id,
        fullName: u.fullName,
        email: u.email,
        phone: u.profile?.phone ?? '',
        avatarUrl: u.profile?.avatarUrl ?? '',
        participantCode: partProf?.participantCode ?? null,
        institution: inst,
        roles: u.roles.map(r => r.role.name)
      }
    })

    return NextResponse.json({ success: true, data }, { status: 200 })
  } catch (err) {
    if (err instanceof SessionAuthError) {
      return NextResponse.json(
        { success: false, message: err.message },
        { status: err.status }
      )
    }
    console.error('[GET /api/admin/trainings/[id]/participants]', err)
    return NextResponse.json(
      { success: false, message: 'Gagal memuat daftar pengguna dari database.' },
      { status: 500 }
    )
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthenticatedSession(req)
    if (!session?.userId) {
      throw new SessionAuthError('Sesi berakhir. Silakan masuk kembali.', 401)
    }

    const { id } = await context.params
    const body = await req.json().catch(() => null)

    const training = await resolveTraining(id)
    if (!training) {
      return NextResponse.json(
        { success: false, message: 'Pelatihan tidak ditemukan.' },
        { status: 404 }
      )
    }

    if (training.quota > 0 && training._count.participants >= training.quota) {
      return NextResponse.json(
        { success: false, message: 'Kuota peserta pelatihan sudah penuh.' },
        { status: 400 }
      )
    }

    const actor = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true, fullName: true }
    })

    const hasUserId =
      body &&
      typeof body === 'object' &&
      'userId' in body &&
      typeof body.userId === 'string' &&
      body.userId.trim().length > 0

    if (hasUserId) {
      const parsed = existingUserSchema.safeParse(body)
      if (!parsed.success) {
        return NextResponse.json(
          {
            success: false,
            message: parsed.error.issues[0]?.message ?? 'User tidak valid.'
          },
          { status: 400 }
        )
      }

      const { userId, institution, notes } = parsed.data

      const result = await prisma.$transaction(async tx => {
        const user = await tx.user.findFirst({
          where: { id: userId, deletedAt: null },
          select: { id: true, fullName: true, email: true }
        })

        if (!user) {
          return {
            error: 'Pengguna tidak ditemukan di database.',
            status: 404 as const
          }
        }

        const existingParticipant = await tx.trainingParticipant.findUnique({
          where: {
            trainingId_userId: {
              trainingId: training.id,
              userId: user.id
            }
          },
          select: { id: true }
        })

        if (existingParticipant) {
          return {
            error: 'Pengguna ini sudah terdaftar pada pelatihan tersebut.',
            status: 409 as const
          }
        }

        const existingPartProf = await tx.participantProfile.findUnique({
          where: { userId: user.id },
          select: { id: true }
        })

        if (!existingPartProf) {
          await tx.participantProfile.create({
            data: {
              userId: user.id,
              participantCode: `PRT-${Date.now().toString().slice(-6)}-${crypto
                .randomBytes(1)
                .toString('hex')
                .toUpperCase()}`,
              institution: institution || null,
              notes: notes || null,
              verificationStatus: 'VERIFIED',
              verifiedAt: new Date()
            }
          })
        } else if (institution || notes) {
          await tx.participantProfile.update({
            where: { userId: user.id },
            data: {
              ...(institution ? { institution } : {}),
              ...(notes ? { notes } : {})
            }
          })
        }

        const participantRole = await tx.role.findFirst({
          where: { name: 'PARTICIPANT', deletedAt: null },
          select: { id: true }
        })

        if (participantRole) {
          await tx.userRole.upsert({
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
              note: 'Ditambahkan dari akun database ke pelatihan'
            }
          })
        }

        const participant = await tx.trainingParticipant.create({
          data: {
            trainingId: training.id,
            userId: user.id,
            attendanceStatus: 'REGISTERED'
          }
        })

        await tx.trainingRegistration.upsert({
          where: {
            trainingId_userId: {
              trainingId: training.id,
              userId: user.id
            }
          },
          update: {
            registrationStatus: 'APPROVED',
            reviewedAt: new Date(),
            reviewedById: actor?.id ?? null,
            reviewedByName: actor?.fullName ?? 'Administrator',
            adminNotes: notes || 'Ditambahkan oleh admin dari database user'
          },
          create: {
            registrationCode: `REG-${Date.now()}-${crypto
              .randomBytes(2)
              .toString('hex')
              .toUpperCase()}`,
            trainingId: training.id,
            userId: user.id,
            registrationStatus: 'APPROVED',
            reviewedAt: new Date(),
            reviewedById: actor?.id ?? null,
            reviewedByName: actor?.fullName ?? 'Administrator',
            adminNotes: notes || 'Ditambahkan oleh admin dari database user'
          }
        })

        await tx.trainingHistory.create({
          data: {
            trainingId: training.id,
            action: TrainingHistoryAction.UPDATED,
            previousValue: {
              _module: 'Peserta',
              _action: 'Peserta ditambahkan dari database user'
            },
            newValue: {
              _module: 'Peserta',
              _action: 'Peserta ditambahkan dari database user',
              name: user.fullName,
              email: user.email
            },
            description: `Menambahkan ${user.fullName} dari database pengguna ke pelatihan.`,
            changedById: actor?.id ?? null,
            changedByName: actor?.fullName ?? 'Administrator'
          }
        })

        return {
          status: 201 as const,
          data: { participant, user }
        }
      })

      if ('error' in result) {
        return NextResponse.json(
          { success: false, message: result.error },
          { status: result.status }
        )
      }

      return NextResponse.json(
        {
          success: true,
          message: 'Peserta berhasil ditambahkan dari database pengguna.',
          data: result.data
        },
        { status: 201 }
      )
    }

    const parsed = createUserSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message ?? 'Data peserta tidak valid.'
        },
        { status: 400 }
      )
    }

    const { fullName, email, phone, password, institution, notes } = parsed.data
    const normalizedEmail = email.toLowerCase()
    const rawPassword =
      password && password.trim().length >= 6
        ? password.trim()
        : `Peserta#${crypto.randomBytes(3).toString('hex')}`
    const passwordHash = await bcrypt.hash(rawPassword, 10)

    const result = await prisma.$transaction(async tx => {
      let user = await tx.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true, fullName: true, email: true }
      })

      if (!user) {
        const baseUsername = normalizedEmail
          .split('@')[0]
          .replace(/[^a-zA-Z0-9._-]/g, '_')
          .slice(0, 40)

        const username = `${baseUsername}_${crypto.randomBytes(2).toString('hex')}`

        user = await tx.user.create({
          data: {
            email: normalizedEmail,
            username,
            fullName,
            passwordHash,
            status: 'ACTIVE',
            isActive: true
          },
          select: { id: true, fullName: true, email: true }
        })

        await tx.profile.create({
          data: {
            userId: user.id,
            phone: phone || null
          }
        })

        await tx.participantProfile.create({
          data: {
            userId: user.id,
            participantCode: `PRT-${Date.now().toString().slice(-6)}-${crypto
              .randomBytes(1)
              .toString('hex')
              .toUpperCase()}`,
            institution: institution || null,
            notes: notes || null,
            verificationStatus: 'VERIFIED',
            verifiedAt: new Date()
          }
        })

        const participantRole = await tx.role.findFirst({
          where: { name: 'PARTICIPANT', deletedAt: null },
          select: { id: true }
        })

        if (participantRole) {
          await tx.userRole.create({
            data: {
              userId: user.id,
              roleId: participantRole.id,
              note: 'Akun dibuatkan & ditambahkan pada detail pelatihan'
            }
          })
        }
      }

      const existingParticipant = await tx.trainingParticipant.findUnique({
        where: {
          trainingId_userId: {
            trainingId: training.id,
            userId: user.id
          }
        },
        select: { id: true }
      })

      if (existingParticipant) {
        return {
          error: 'Peserta ini sudah terdaftar pada pelatihan tersebut.',
          status: 409 as const
        }
      }

      const participant = await tx.trainingParticipant.create({
        data: {
          trainingId: training.id,
          userId: user.id,
          attendanceStatus: 'REGISTERED'
        }
      })

      await tx.trainingRegistration.upsert({
        where: {
          trainingId_userId: {
            trainingId: training.id,
            userId: user.id
          }
        },
        update: {
          registrationStatus: 'APPROVED',
          reviewedAt: new Date(),
          reviewedById: actor?.id ?? null,
          reviewedByName: actor?.fullName ?? 'Administrator',
          adminNotes: notes || 'Akun baru & ditambahkan oleh admin'
        },
        create: {
          registrationCode: `REG-${Date.now()}-${crypto
            .randomBytes(2)
            .toString('hex')
            .toUpperCase()}`,
          trainingId: training.id,
          userId: user.id,
          registrationStatus: 'APPROVED',
          reviewedAt: new Date(),
          reviewedById: actor?.id ?? null,
          reviewedByName: actor?.fullName ?? 'Administrator',
          adminNotes: notes || 'Akun baru & ditambahkan oleh admin'
        }
      })

      return {
        status: 201 as const,
        data: {
          participant,
          user
        }
      }
    })

    if ('error' in result) {
      return NextResponse.json(
        { success: false, message: result.error },
        { status: result.status }
      )
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Akun peserta baru berhasil dibuat dan didaftarkan.',
        data: result.data
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof SessionAuthError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status }
      )
    }
    console.error('[POST /api/admin/trainings/[id]/participants]', error)
    return NextResponse.json(
      { success: false, message: 'Gagal menambahkan peserta pelatihan.' },
      { status: 500 }
    )
  }
}
