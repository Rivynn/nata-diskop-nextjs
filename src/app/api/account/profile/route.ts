import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { apiResponse } from '@/libs/response'
import { ProfileError, ProfileService } from '@/services/profile.service'
import { updateProfileSchema } from '@/validations/profile.schema'

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId()

    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const data = await ProfileService.getProfile(userId)

    return apiResponse.success(data, 'Data profil berhasil dimuat.')
  } catch (error) {
    if (error instanceof ProfileError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }

    console.error('GET /api/account/profile error:', error)

    return NextResponse.json({ success: false, message: 'Gagal memuat data profil.' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId()

    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const body = await req.json()
    const parsed = updateProfileSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Data profil tidak valid.',
          errors: parsed.error.flatten().fieldErrors
        },
        { status: 400 }
      )
    }

    const meta = {
      ipAddress: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null,
      userAgent: req.headers.get('user-agent')?.slice(0, 255) || null
    }

    const updated = await ProfileService.updateProfile(userId, parsed.data, meta)

    return apiResponse.success(updated, 'Perubahan profil berhasil disimpan.')
  } catch (error) {
    if (error instanceof ProfileError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }

    console.error('PATCH /api/account/profile error:', error)

    return NextResponse.json({ success: false, message: 'Gagal menyimpan perubahan profil.' }, { status: 500 })
  }
}
