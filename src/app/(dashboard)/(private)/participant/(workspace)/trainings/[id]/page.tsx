import ParticipantTrainingDetailView from '@/views/participant/training-detail'

type Props = {
  params: Promise<{ id: string }>
}

export const metadata = {
  title: 'Info Pelatihan'
}

const ParticipantTrainingDetailPage = async ({ params }: Props) => {
  const { id } = await params

  return <ParticipantTrainingDetailView trainingId={id} />
}

export default ParticipantTrainingDetailPage
