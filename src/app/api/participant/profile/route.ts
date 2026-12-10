import { NextRequest, NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  ParticipantProfileService,
  type UpdateParticipantProfileInput,
  type UploadedDocFile
} from '@/services/participant/participantProfile.service'

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const result = await ParticipantProfileService.getByUserId(userId)
    return NextResponse.json(
      { success: result.success, message: result.message, data: result.data },
      { status: result.statusCode, headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    console.error('GET /api/participant/profile error:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal memuat biodata peserta.' },
      { status: 500 }
    )
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const contentType = req.headers.get('content-type') || ''
    let body: UpdateParticipantProfileInput
    const uploadedFiles: UploadedDocFile[] = []

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData()
      const rawPayload = formData.get('payload')

      if (typeof rawPayload !== 'string') {
        return NextResponse.json(
          { success: false, message: 'Payload formulir tidak valid.' },
          { status: 400 }
        )
      }

      body = JSON.parse(rawPayload) as UpdateParticipantProfileInput

      const slotMap: { field: string; key: 'ktp' | 'ijazah' | 'sertifikat'; title: string }[] = [
        { field: 'doc_ktp', key: 'ktp', title: 'Foto / Scan KTP' },
        { field: 'doc_ijazah', key: 'ijazah', title: 'Ijazah Terakhir' },
        { field: 'doc_sertifikat', key: 'sertifikat', title: 'Sertifikat Pendukung' }
      ]

      for (const slot of slotMap) {
        const file = formData.get(slot.field)
        if (file instanceof File && file.size > 0) {
          uploadedFiles.push({ key: slot.key, title: slot.title, file })
        }
      }

      const additionalEntries = formData.getAll('doc_additional')
      for (const entry of additionalEntries) {
        if (entry instanceof File && entry.size > 0) {
          uploadedFiles.push({
            key: 'additional',
            title: 'Dokumen Pendukung Lainnya',
            file: entry
          })
        }
      }

      body.uploadedFiles = uploadedFiles
    } else {
      body = (await req.json()) as UpdateParticipantProfileInput
    }

    const result = await ParticipantProfileService.updateByUserId(userId, body)

    return NextResponse.json(
      {
        success: result.success,
        message: result.message ?? 'Biodata berhasil disimpan.',
        data: result.data
      },
      { status: result.statusCode }
    )
  } catch (error) {
    console.error('PATCH /api/participant/profile error:', error)
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal menyimpan biodata peserta.'
      },
      { status: 500 }
    )
  }
}
