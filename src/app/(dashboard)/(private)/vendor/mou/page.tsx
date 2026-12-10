import { redirect } from 'next/navigation'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { VendorPortalService } from '@/services/vendor/vendor-portal.service'
import VendorMouView from '@/views/vendor/VendorMouView'

export const dynamic = 'force-dynamic'

export default async function VendorMouPage() {
  const userId = await getAuthenticatedUserId()

  if (!userId) {
    redirect('/auth/login?callbackUrl=/vendor/mou')
  }

  const mou = await VendorPortalService.getMouDetails(userId)

  if (!mou) {
    redirect('/auth/login?callbackUrl=/vendor/mou')
  }

  return (
    <VendorMouView
      linked={mou.linked}
      company={mou.company}
      documents={mou.documents}
      statusHistory={mou.statusHistory}
    />
  )
}
