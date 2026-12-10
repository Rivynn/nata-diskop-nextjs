import ParticipantLearningEvaluationsView from '@/views/participant/learning/evaluations'

type Props = {
  params: Promise<{ id: string }>
}

export const metadata = {
  title: 'Evaluasi Instruktur'
}

const ParticipantLearningEvaluationsPage = async ({ params }: Props) => {
  const { id } = await params

  return <ParticipantLearningEvaluationsView trainingId={id} />
}

export default ParticipantLearningEvaluationsPage
