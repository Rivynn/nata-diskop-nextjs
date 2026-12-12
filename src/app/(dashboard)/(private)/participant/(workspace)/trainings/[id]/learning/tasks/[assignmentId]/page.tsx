import ParticipantTaskDetailView from '@/views/participant/learning/tasks/ParticipantTaskDetailView'

export default async function ParticipantLearningTaskDetailPage({
  params
}: {
  params: Promise<{ id: string; assignmentId: string }>
}) {
  const { id, assignmentId } = await params

  return <ParticipantTaskDetailView trainingId={id} assignmentId={assignmentId} />
}
