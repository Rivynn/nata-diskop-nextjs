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

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const data = await vendorService.getVendorById(id)

    return NextResponse.json({ success: true, data })
  } catch (error) {
    return handleError(error, 'Gagal memuat detail perusahaan mitra.')
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const body = await request.json().catch(() => null)

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Format payload tidak valid.' },
        { status: 400 }
      )
    }

    const { vendor, statusChanged } = await vendorService.updateVendor(id, body)

    return NextResponse.json({
      success: true,
      message: statusChanged
        ? `Status ${vendor.companyName} berhasil diperbarui.`
        : 'Data perusahaan mitra berhasil diperbarui.',
      data: vendor
    })
  } catch (error) {
    return handleError(error, 'Gagal memperbarui data perusahaan mitra.')
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const deleted = await vendorService.softDeleteVendor(id)

    return NextResponse.json({
      success: true,
      message: `Data perusahaan ${deleted.companyName} berhasil dihapus.`
    })
  } catch (error) {
    return handleError(error, 'Gagal menghapus data perusahaan mitra.')
  }
}
