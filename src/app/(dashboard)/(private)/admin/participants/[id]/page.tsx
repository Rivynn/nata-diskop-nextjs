import ParticipantDetailView from '@/views/participants/detail/ParticipantDetailView'

export default async function AdminParticipantDetailPage(props: {
  params: Promise<{ id: string }>
}) {
  const { id } = await props.params

  return <ParticipantDetailView participantId={id} viewerRoleHint='admin' />
}
