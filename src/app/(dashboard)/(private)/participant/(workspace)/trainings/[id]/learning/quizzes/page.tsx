import ParticipantQuizzesView from '@/views/participant/learning/quizzes/ParticipantQuizzesView'

export default async function ParticipantLearningQuizzesPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return <ParticipantQuizzesView trainingId={id} />
}
