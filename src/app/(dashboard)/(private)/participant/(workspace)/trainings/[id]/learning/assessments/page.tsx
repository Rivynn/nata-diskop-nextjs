import ParticipantLearningAssessmentsView from '@/views/participant/learning/assessments'

type Props = {
  params: Promise<{ id: string }>
}

export const metadata = {
  title: 'Nilai & Kelulusan'
}

const ParticipantLearningAssessmentsPage = async ({ params }: Props) => {
  const { id } = await params

  return <ParticipantLearningAssessmentsView trainingId={id} />
}

export default ParticipantLearningAssessmentsPage
