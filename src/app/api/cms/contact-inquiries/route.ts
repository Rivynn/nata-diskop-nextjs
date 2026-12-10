import { NextResponse, type NextRequest } from 'next/server'

import { SystemIntegrationError } from '@/services/system-integrations.service'
import { ContactInquiryService } from '@/services/contact-inquiry.service'

function extractRequestMeta(req: NextRequest) {
  const forwarded = req.headers.get('x-forwarded-for')
  const ipAddress = forwarded ? forwarded.split(',')[0]?.trim() : req.headers.get('x-real-ip')
  const userAgent = req.headers.get('user-agent')

  return {
    ipAddress: ipAddress || null,
    userAgent: userAgent || null
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')?.trim() || undefined
    const status = searchParams.get('status')?.trim() || undefined
    const search = searchParams.get('search')?.trim() || undefined

    const result = await ContactInquiryService.listInquiries({
      id,
      status,
      search
    })

    return NextResponse.json({
      success: true,
      data: result.items,
      canDelete: result.canDelete
    })
  } catch (error) {
    if (error instanceof SystemIntegrationError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[GET_CONTACT_INQUIRIES_ERROR]:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat daftar pesan masuk.' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null)

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Format data permintaan tidak valid.' },
        { status: 400 }
      )
    }

    const meta = extractRequestMeta(req)
    const created = await ContactInquiryService.createPublicInquiry(
      {
        fullName: body.fullName,
        email: body.email,
        message: body.message,
        honeypot: body.honeypot ?? null
      },
      meta
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Pesan Anda berhasil dikirim. Tim DISKOP akan menindaklanjutinya.',
        data: created
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof SystemIntegrationError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[POST_CONTACT_INQUIRY_ERROR]:', error)

    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan saat mengirim pesan.' },
      { status: 500 }
    )
  }
}
