import ParticipantLearningPostTrainingView from '@/views/participant/learning/post-training/index'

type Props = {
  params: Promise<{ id: string }>
}

export const metadata = {
  title: 'Pascapelatihan'
}

const ParticipantLearningPostTrainingPage = async ({ params }: Props) => {
  const { id } = await params

  return <ParticipantLearningPostTrainingView trainingId={id} />
}

export default ParticipantLearningPostTrainingPage
