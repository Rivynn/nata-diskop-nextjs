import { redirect } from 'next/navigation'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { VendorPortalService } from '@/services/vendor/vendor-portal.service'
import VendorGraduatesView from '@/views/vendor/VendorGraduatesView'

export const dynamic = 'force-dynamic'

type PageProps = {
  searchParams?: Promise<{ trainingId?: string }>
}

export default async function VendorGraduatesPage({ searchParams }: PageProps) {
  const userId = await getAuthenticatedUserId()

  if (!userId) {
    redirect('/auth/login?callbackUrl=/vendor/graduates')
  }

  const [recap, resolvedParams] = await Promise.all([
    VendorPortalService.getGraduatesRecap(userId),
    searchParams ?? Promise.resolve({})
  ])

  if (!recap) {
    redirect('/auth/login?callbackUrl=/vendor/graduates')
  }

  return (
    <VendorGraduatesView
      linked={recap.linked}
      company={recap.company}
      trainings={recap.trainings}
      graduates={recap.graduates}
      initialTrainingId={
        'trainingId' in resolvedParams && typeof resolvedParams.trainingId === 'string'
          ? resolvedParams.trainingId
          : 'all'
      }
    />
  )
}
