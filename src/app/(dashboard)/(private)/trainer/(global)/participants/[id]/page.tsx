import ParticipantDetailView from '@/views/participants/detail/ParticipantDetailView'

export default async function TrainerParticipantDetailPage(props: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ trainingId?: string }>
}) {
  const [{ id }, query] = await Promise.all([props.params, props.searchParams])

  return (
    <ParticipantDetailView
      participantId={id}
      viewerRoleHint='trainer'
      backTrainingId={query?.trainingId ?? null}
    />
  )
}
