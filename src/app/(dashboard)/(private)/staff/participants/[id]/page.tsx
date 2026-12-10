import ParticipantDetailView from '@/views/participants/detail/ParticipantDetailView'

export default async function StaffParticipantDetailPage(props: {
  params: Promise<{ id: string }>
}) {
  const { id } = await props.params

  return <ParticipantDetailView participantId={id} viewerRoleHint='staff' />
}
