import { redirect } from 'next/navigation'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { VendorPortalService } from '@/services/vendor/vendor-portal.service'
import VendorTrainingsView from '@/views/vendor/VendorTrainingsView'

export const dynamic = 'force-dynamic'

export default async function VendorTrainingsPage() {
  const userId = await getAuthenticatedUserId()

  if (!userId) {
    redirect('/auth/login?callbackUrl=/vendor/trainings')
  }

  const overview = await VendorPortalService.getOverview(userId)

  if (!overview) {
    redirect('/auth/login?callbackUrl=/vendor/trainings')
  }

  return <VendorTrainingsView data={overview} />
}
