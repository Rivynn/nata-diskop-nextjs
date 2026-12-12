import ParticipantQuizRunnerView from '@/views/participant/learning/quizzes/ParticipantQuizRunnerView'

export default async function ParticipantLearningQuizDetailPage({
  params
}: {
  params: Promise<{ id: string; arenaId: string }>
}) {
  const { id, arenaId } = await params

  return <ParticipantQuizRunnerView trainingId={id} arenaId={arenaId} />
}
