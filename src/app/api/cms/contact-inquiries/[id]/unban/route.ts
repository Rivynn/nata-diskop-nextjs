import { NextResponse, type NextRequest } from 'next/server'
import { SystemIntegrationError } from '@/services/system-integrations.service'
import { ContactInquiryService } from '@/services/contact-inquiry.service'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))

    const data = await ContactInquiryService.unbanSender(body, {
      userAgent: req.headers.get('user-agent') || undefined
    })

    return NextResponse.json({ success: true, message: 'Blokir pengirim berhasil dibuka.', data })
  } catch (error) {
    if (error instanceof SystemIntegrationError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }
    return NextResponse.json({ success: false, message: 'Gagal membuka blokir.' }, { status: 500 })
  }
}
