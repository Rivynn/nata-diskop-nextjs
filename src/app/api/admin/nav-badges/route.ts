import { NextResponse } from 'next/server'

import {
  InquiryStatus,
  ParticipantVerificationStatus,
  RegistrationStatus
} from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'

export async function GET() {
  try {
    const [pendingRegistrations, pendingParticipants, contactInquiries] =
      await Promise.all([
        prisma.trainingRegistration.count({
          where: {
            registrationStatus: RegistrationStatus.PENDING,
            training: { deletedAt: null },
            user: { deletedAt: null }
          }
        }),
        prisma.participantProfile.count({
          where: {
            verificationStatus: ParticipantVerificationStatus.PENDING,
            user: { deletedAt: null }
          }
        }),
        prisma.contactInquiry.count({
          where: {
            status: InquiryStatus.NEW
          }
        })
      ])

    return NextResponse.json(
      {
        success: true,
        data: {
          pendingRegistrations,
          pendingParticipants,
          contactInquiries
        }
      },
      { status: 200 }
    )
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error ? err.message : 'Gagal memuat badge navigasi.'
      },
      { status: 500 }
    )
  }
}
