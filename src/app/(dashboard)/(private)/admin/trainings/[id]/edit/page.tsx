'use client'

import { useParams, useRouter, useSearchParams } from 'next/navigation'

import EditTraining from '@/views/admin/trainings/edit'

const EditTrainingPage = () => {
  const router = useRouter()
  const params = useParams<{ id: string }>()
  const searchParams = useSearchParams()

  const trainingId = String(params?.id ?? '')
  const rawStep = Number(searchParams.get('step') ?? '0')
  const initialStep = Number.isFinite(rawStep) && rawStep >= 0 ? rawStep : 0

  return (
    <EditTraining
      trainingId={trainingId}
      initialStep={initialStep}
      onCancel={() => router.push('/admin/trainings')}
      onSuccess={() => {
        router.refresh()
      }}
    />
  )
}

export default EditTrainingPage
