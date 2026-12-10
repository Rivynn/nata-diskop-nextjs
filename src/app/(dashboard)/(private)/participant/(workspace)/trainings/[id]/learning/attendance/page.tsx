import ParticipantLearningAttendanceView from '@/views/participant/learning/attendance'

type Props = {
  params: Promise<{ id: string }>
}

export const metadata = {
  title: 'Absensi Pelatihan'
}

const ParticipantLearningAttendancePage = async ({ params }: Props) => {
  const { id } = await params

  return <ParticipantLearningAttendanceView trainingId={id} />
}

export default ParticipantLearningAttendancePage
