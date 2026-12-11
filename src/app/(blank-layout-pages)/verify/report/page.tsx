import type { ReportVerificationPayload } from '@/libs/report-qr'
import { SignatureService } from '@/services/signature.service'
import VerifyReportView from '@/views/verify/VerifyReportView'

type PageProps = {
  searchParams: Promise<{ d?: string }>
}

export const dynamic = 'force-dynamic'

function decodePayload(raw?: string): ReportVerificationPayload | null {
  if (!raw || typeof raw !== 'string') return null
  try {
    const json = Buffer.from(raw, 'base64url').toString('utf8')
    const parsed = JSON.parse(json) as Partial<ReportVerificationPayload>
    if (!parsed || typeof parsed.docNumber !== 'string') return null
    return {
      docNumber: parsed.docNumber,
      reportType: String(parsed.reportType ?? 'Laporan'),
      generatedAt: String(parsed.generatedAt ?? ''),
      signerName: String(parsed.signerName ?? 'Pejabat Penandatangan'),
      signerNip: parsed.signerNip ?? null,
      signaturePublicId: parsed.signaturePublicId ?? null,
      filterSummary: String(parsed.filterSummary ?? '-'),
      totalRows: Number(parsed.totalRows ?? 0)
    }
  } catch {
    return null
  }
}

const VerifyReportPage = async ({ searchParams }: PageProps) => {
  const { d } = await searchParams
  const payload = decodePayload(d)
  const signature = payload?.signaturePublicId
    ? await SignatureService.verifyByCode(payload.signaturePublicId)
    : null

  return <VerifyReportView payload={payload} signature={signature} />
}

export default VerifyReportPage
