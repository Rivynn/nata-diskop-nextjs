import { NextResponse, type NextRequest } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import {
  ProfileMediaService,
  type ProfileMediaCategoryKey
} from '@/services/profile-media.service'

const VALID_CATEGORIES = new Set<ProfileMediaCategoryKey>([
  'photo',
  'identity',
  'education',
  'certificate',
  'administration',
  'other'
])

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const items = await ProfileMediaService.listForUser(userId)

    return NextResponse.json(
      { success: true, data: items },
      { status: 200, headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    console.error('GET /api/account/media error:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal memuat dokumen dan media profil.' },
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

    const formData = await req.formData()
    const title = String(formData.get('title') ?? '')
    const description = String(formData.get('description') ?? '')
    const rawCat = String(formData.get('category') ?? 'other').toLowerCase() as ProfileMediaCategoryKey
    const category = VALID_CATEGORIES.has(rawCat) ? rawCat : 'other'
    const file = formData.get('file')

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, message: 'File dokumen wajib diunggah.' },
        { status: 400 }
      )
    }

    const result = await ProfileMediaService.uploadMedia(userId, {
      title,
      description,
      category,
      file
    })

    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        data: result.success ? result.data : undefined
      },
      { status: result.statusCode }
    )
  } catch (error) {
    console.error('POST /api/account/media error:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal mengunggah dokumen profil.' },
      { status: 500 }
    )
  }
}
