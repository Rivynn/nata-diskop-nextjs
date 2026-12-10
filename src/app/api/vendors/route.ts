import { NextResponse, type NextRequest } from 'next/server'

import { VendorServiceError, vendorService } from '@/services/vendor.service'

const handleError = (error: unknown, fallbackMessage: string) => {
  if (error instanceof VendorServiceError) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: error.statusCode }
    )
  }

  console.error(fallbackMessage, error)

  return NextResponse.json(
    { success: false, message: fallbackMessage },
    { status: 500 }
  )
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    const data = await vendorService.listVendors({
      search: searchParams.get('search') ?? undefined,
      status: searchParams.get('status') ?? undefined,
      sector: searchParams.get('sector') ?? undefined
    })

    return NextResponse.json({ success: true, data })
  } catch (error) {
    return handleError(error, 'Gagal memuat data perusahaan mitra.')
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null)

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Format payload tidak valid.' },
        { status: 400 }
      )
    }

    const created = await vendorService.createVendor(body)

    return NextResponse.json(
      {
        success: true,
        message: `${created.companyName} (${created.vendorCode}) berhasil didaftarkan.`,
        data: created
      },
      { status: 201 }
    )
  } catch (error) {
    return handleError(error, 'Gagal menyimpan data perusahaan mitra.')
  }
}
