import { notFound } from 'next/navigation'

import { prisma } from '@/libs/prisma'
import { getTrainingDetailService } from '@/services/training-detail.service'
import TrainingDetailsView from '@/views/admin/trainings/details'

type PageProps = {
  params: Promise<{
    id: string
  }>
}

const StaffTrainingDetailsPage = async ({ params }: PageProps) => {
  const { id } = await params
  const training = await getTrainingDetailService(prisma, id)

  if (!training) {
    notFound()
  }

  return (
    <TrainingDetailsView
      data={training as unknown as any}
      readOnly
      backPath='/staff/trainings'
    />
  )
}

export default StaffTrainingDetailsPage
