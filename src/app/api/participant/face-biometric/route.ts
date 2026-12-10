import { NextRequest, NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { FaceBiometricService } from '@/services/participant/faceBiometric.service'

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const data = await FaceBiometricService.getStatus(userId)

    return NextResponse.json(
      { success: true, data },
      { status: 200, headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (err) {
    console.error('GET /api/participant/face-biometric error:', err)
    return NextResponse.json(
      { success: false, message: 'Gagal memuat status registrasi wajah.' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const body = await req.json().catch(() => ({}))
    const result = await FaceBiometricService.registerOrUpdate(userId, {
      descriptors: body?.descriptors,
      poseLabels: body?.poseLabels
    })

    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        data: result.success ? result.data : undefined
      },
      { status: result.statusCode }
    )
  } catch (err) {
    console.error('POST /api/participant/face-biometric error:', err)
    return NextResponse.json(
      { success: false, message: 'Gagal menyimpan registrasi wajah.' },
      { status: 500 }
    )
  }
}

export async function DELETE() {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const result = await FaceBiometricService.deleteBiometric(userId)

    return NextResponse.json(
      { success: result.success, message: result.message },
      { status: result.statusCode }
    )
  } catch (err) {
    console.error('DELETE /api/participant/face-biometric error:', err)
    return NextResponse.json(
      { success: false, message: 'Gagal menghapus data wajah.' },
      { status: 500 }
    )
  }
}
