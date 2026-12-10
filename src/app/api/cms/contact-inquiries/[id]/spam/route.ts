import { NextResponse, type NextRequest } from 'next/server'
import { SystemIntegrationError } from '@/services/system-integrations.service'
import { ContactInquiryService } from '@/services/contact-inquiry.service'

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params

    const data = await ContactInquiryService.markAsSpam(id, {
      userAgent: req.headers.get('user-agent') || undefined
    })

    return NextResponse.json({ success: true, message: 'Pesan ditandai sebagai spam.', data })
  } catch (error) {
    if (error instanceof SystemIntegrationError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }
    return NextResponse.json({ success: false, message: 'Gagal menandai spam.' }, { status: 500 })
  }
}
