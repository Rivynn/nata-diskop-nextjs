import { CardVerifyService } from '@/services/verify/card-verify.service'
import VerifyCardView from '@/views/verify/VerifyCardView'

type PageProps = {
  params: Promise<{ code: string }>
  searchParams: Promise<{ type?: string; training?: string }>
}

export const dynamic = 'force-dynamic'

const VerifyCardPage = async ({ params, searchParams }: PageProps) => {
  const { code } = await params
  const { type, training } = await searchParams
  const decodedCode = decodeURIComponent(code)
  const card = await CardVerifyService.verifyCard(decodedCode, {
    type,
    trainingCode: training
  })

  return <VerifyCardView initialCode={decodedCode} card={card} />
}

export default VerifyCardPage
