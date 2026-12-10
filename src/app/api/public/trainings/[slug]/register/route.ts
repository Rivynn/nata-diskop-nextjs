import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { getAuthenticatedSession } from '@/libs/auth-session'
import { PublicRegistrationService } from '@/services/public/public-registration.service'

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params
    const session = await getAuthenticatedSession(req)

    const result = await PublicRegistrationService.getRegistrationContext(
      slug,
      session?.userId ?? null
    )

    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        ...(result.data ? { data: result.data } : {})
      },
      {
        status: result.statusCode,
        headers: { 'Cache-Control': 'no-store, max-age=0' }
      }
    )
  } catch (error) {
    console.error('GET /api/public/trainings/[slug]/register error:', error)

    return NextResponse.json(
      {
        success: false,
        message: 'Gagal memuat data pendaftaran pelatihan.'
      },
      { status: 500 }
    )
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const session = await getAuthenticatedSession(req)

    if (!session?.userId) {
      return NextResponse.json(
        {
          success: false,
          message: 'Silakan buat akun atau masuk terlebih dahulu untuk mendaftar pelatihan.'
        },
        { status: 401 }
      )
    }

    const { slug } = await context.params
    const formData = await req.formData()

    const getStr = (key: string) => {
      const val = formData.get(key)

      return typeof val === 'string' ? val.trim() : undefined
    }

    let reusedDocIds: string[] | undefined
    const rawReused = formData.get('reusedDocIds')

    if (typeof rawReused === 'string' && rawReused.trim()) {
      try {
        const parsed = JSON.parse(rawReused)

        if (Array.isArray(parsed)) {
          reusedDocIds = parsed.filter(item => typeof item === 'string')
        }
      } catch {
        reusedDocIds = undefined
      }
    }

    const uploadedFiles: {
      docKey: 'ktp' | 'ijazah' | 'sertifikat' | 'additional'
      title: string
      file: File
    }[] = []

    const slotKeys: ('ktp' | 'ijazah' | 'sertifikat')[] = ['ktp', 'ijazah', 'sertifikat']
    const slotLabels: Record<'ktp' | 'ijazah' | 'sertifikat', string> = {
      ktp: 'Scan / Foto KTP',
      ijazah: 'Scan Ijazah Terakhir',
      sertifikat: 'Dokumen / Sertifikat Pendukung'
    }

    for (const key of slotKeys) {
      const file = formData.get(`doc_${key}`)

      if (file instanceof File && file.size > 0) {
        uploadedFiles.push({
          docKey: key,
          title: slotLabels[key],
          file
        })
      }
    }

    const extraFiles = formData.getAll('doc_additional')
    const extraTitles = formData.getAll('doc_additional_title')

    extraFiles.forEach((entry, idx) => {
      if (entry instanceof File && entry.size > 0) {
        const customTitle =
          typeof extraTitles[idx] === 'string' && extraTitles[idx].trim()
            ? extraTitles[idx].trim()
            : entry.name

        uploadedFiles.push({
          docKey: 'additional',
          title: customTitle,
          file: entry
        })
      }
    })

    const result = await PublicRegistrationService.submitPublicRegistration(
      slug,
      session.userId,
      {
        fullName: getStr('fullName'),
        phone: getStr('phone'),
        nik: getStr('nik'),
        birthPlace: getStr('birthPlace'),
        birthDate: getStr('birthDate'),
        gender: getStr('gender'),
        provinceCode: getStr('provinceCode'),
        provinceName: getStr('provinceName'),
        regencyCode: getStr('regencyCode'),
        regencyName: getStr('regencyName'),
        districtCode: getStr('districtCode'),
        districtName: getStr('districtName'),
        villageCode: getStr('villageCode'),
        villageName: getStr('villageName'),
        address: getStr('address'),
        postalCode: getStr('postalCode'),
        education: getStr('education'),
        institution: getStr('institution'),
        occupation: getStr('occupation'),
        businessName: getStr('businessName'),
        businessField: getStr('businessField'),
        motivation: getStr('motivation'),
        notes: getStr('notes'),
        acceptedRequirements: formData.get('acceptedRequirements') === 'true',
        reusedDocIds,
        uploadedFiles
      }
    )

    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        ...('data' in result && result.data ? { data: result.data } : {})
      },
      {
        status: result.statusCode,
        headers: { 'Cache-Control': 'no-store, max-age=0' }
      }
    )
  } catch (error) {
    console.error('POST /api/public/trainings/[slug]/register error:', error)

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : 'Terjadi kesalahan saat mengirim pendaftaran pelatihan.'
      },
      { status: 500 }
    )
  }
}
