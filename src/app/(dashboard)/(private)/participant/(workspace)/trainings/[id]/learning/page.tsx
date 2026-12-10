import ParticipantLearningView from '@/views/participant/learning'

type Props = {
  params: Promise<{ id: string }>
}

export const metadata = {
  title: 'Ruang Belajar Pelatihan'
}

const ParticipantLearningPage = async ({ params }: Props) => {
  const { id } = await params

  return <ParticipantLearningView trainingId={id} />
}

export default ParticipantLearningPage
