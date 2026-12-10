export type ReportVerificationPayload = {
  docNumber: string
  reportType: string
  generatedAt: string
  signerName: string
  signerNip?: string | null
  signaturePublicId?: string | null
  filterSummary: string
  totalRows: number
}

export function buildReportVerificationUrl(
  baseUrl: string,
  payload: ReportVerificationPayload
): string {
  const cleanBase = baseUrl.replace(/\/+$/, '')
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')

  return `${cleanBase}/verify/report?d=${encoded}`
}
