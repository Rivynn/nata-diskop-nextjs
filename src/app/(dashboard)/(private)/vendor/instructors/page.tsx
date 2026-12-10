import { redirect } from 'next/navigation'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { VendorPortalService } from '@/services/vendor/vendor-portal.service'
import VendorInstructorsView from '@/views/vendor/VendorInstructorsView'

export const dynamic = 'force-dynamic'

export default async function VendorInstructorsPage() {
  const userId = await getAuthenticatedUserId()

  if (!userId) {
    redirect('/auth/login?callbackUrl=/vendor/instructors')
  }

  const overview = await VendorPortalService.getOverview(userId)

  if (!overview) {
    redirect('/auth/login?callbackUrl=/vendor/instructors')
  }

  return <VendorInstructorsView data={overview} />
}
