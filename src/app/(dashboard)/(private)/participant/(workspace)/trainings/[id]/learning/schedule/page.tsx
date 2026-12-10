import ParticipantLearningScheduleView from '@/views/participant/learning/schedule'

type Props = {
  params: Promise<{ id: string }>
}

export const metadata = {
  title: 'Jadwal Sesi Pelatihan'
}

const ParticipantLearningSchedulePage = async ({ params }: Props) => {
  const { id } = await params

  return <ParticipantLearningScheduleView trainingId={id} />
}

export default ParticipantLearningSchedulePage
