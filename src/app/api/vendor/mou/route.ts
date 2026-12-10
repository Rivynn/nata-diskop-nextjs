import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { VendorPortalService } from '@/services/vendor/vendor-portal.service'

export async function GET(req: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId(req)

    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    if (!(await VendorPortalService.hasVendorAccess(userId))) {
      return NextResponse.json(
        { success: false, message: 'Akses ditolak. Khusus mitra vendor.' },
        { status: 403 }
      )
    }

    const mouData = await VendorPortalService.getMouDetails(userId)

    return NextResponse.json(
      { success: true, data: mouData },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    console.error('GET /api/vendor/mou error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat dokumen MoU vendor.' },
      { status: 500 }
    )
  }
}
