import ParticipantLearningCertificateView from '@/views/participant/learning/certificate'

type Props = {
  params: Promise<{ id: string }>
}

export const metadata = {
  title: 'Sertifikat Pelatihan'
}

const ParticipantLearningCertificatePage = async ({ params }: Props) => {
  const { id } = await params

  return <ParticipantLearningCertificateView trainingId={id} />
}

export default ParticipantLearningCertificatePage
