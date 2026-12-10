import { redirect } from 'next/navigation'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { VendorPortalService } from '@/services/vendor/vendor-portal.service'
import VendorDashboardView from '@/views/vendor/VendorDashboardView'

export const dynamic = 'force-dynamic'

export default async function VendorDashboardPage() {
  const userId = await getAuthenticatedUserId()

  if (!userId) {
    redirect('/auth/login?callbackUrl=/vendor')
  }

  const overview = await VendorPortalService.getOverview(userId)

  if (!overview) {
    redirect('/auth/login?callbackUrl=/vendor')
  }

  return <VendorDashboardView data={overview} />
}
