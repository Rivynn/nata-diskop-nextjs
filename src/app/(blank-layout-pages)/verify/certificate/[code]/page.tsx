import { CertificateVerifyService } from '@/services/certificates/certificateVerify.service'
import VerifyCertificateView from '@/views/certificates/VerifyCertificateView'

type PageProps = {
  params: Promise<{ code: string }>
}

export const dynamic = 'force-dynamic'

const VerifyCertificatePage = async ({ params }: PageProps) => {
  const { code } = await params
  const decodedCode = decodeURIComponent(code)
  const certificate = await CertificateVerifyService.findByCodeOrPublicId(decodedCode)

  return <VerifyCertificateView initialCode={decodedCode} certificate={certificate} />
}

export default VerifyCertificatePage
