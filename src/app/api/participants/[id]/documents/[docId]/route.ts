import { NextResponse } from 'next/server'

import { DocumentVerificationStatus } from '@/generated/prisma/client'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import { ParticipantDetailService } from '@/services/participant/participant-detail.service'

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string; docId: string }> }
) {
  try {
    const viewerUserId = await getAuthenticatedUserId()
    if (!viewerUserId) {
      return NextResponse.json(
        { success: false, message: 'Sesi pengguna tidak valid.' },
        { status: 401 }
      )
    }

    const { id, docId } = await context.params
    const body = await req.json().catch(() => ({}))

    const rawStatus = String(body?.verificationStatus ?? '').toUpperCase()
    const allowed: Record<string, DocumentVerificationStatus> = {
      PENDING: DocumentVerificationStatus.PENDING,
      APPROVED: DocumentVerificationStatus.APPROVED,
      REJECTED: DocumentVerificationStatus.REJECTED
    }

    const verificationStatus = allowed[rawStatus]
    if (!verificationStatus) {
      return NextResponse.json(
        { success: false, message: 'Status verifikasi dokumen tidak valid.' },
        { status: 400 }
      )
    }

    const result = await ParticipantDetailService.verifyProfileDocument(
      viewerUserId,
      id,
      docId,
      {
        verificationStatus,
        verificationNotes: typeof body?.verificationNotes === 'string' ? body.verificationNotes : null
      }
    )

    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        data: result.success ? result.data : undefined
      },
      { status: result.statusCode }
    )
  } catch (err) {
    console.error('PATCH /api/participants/[id]/documents/[docId] error:', err)
    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui status verifikasi dokumen.' },
      { status: 500 }
    )
  }
}
