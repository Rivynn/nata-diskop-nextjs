import { SignatureService } from '@/services/signature.service'
import VerifySignatureView from '@/views/verify/VerifySignatureView'

type PageProps = {
  params: Promise<{ code: string }>
}

export const dynamic = 'force-dynamic'

const VerifySignaturePage = async ({ params }: PageProps) => {
  const { code } = await params
  const decodedCode = decodeURIComponent(code)
  const signature = await SignatureService.verifyByCode(decodedCode)

  return <VerifySignatureView initialCode={decodedCode} signature={signature} />
}

export default VerifySignaturePage
