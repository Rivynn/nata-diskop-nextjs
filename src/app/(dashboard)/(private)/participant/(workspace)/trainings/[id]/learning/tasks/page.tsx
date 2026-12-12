import ParticipantTasksView from '@/views/participant/learning/tasks/ParticipantTasksView'

export default async function ParticipantLearningTasksPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return <ParticipantTasksView trainingId={id} />
}
