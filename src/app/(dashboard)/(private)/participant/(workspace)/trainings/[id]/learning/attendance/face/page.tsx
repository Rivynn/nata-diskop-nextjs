import ParticipantFaceAttendanceView from '@/views/participant/learning/attendance/ParticipantFaceAttendanceView'

export default async function ParticipantLearningFaceAttendancePage(props: {
  params: Promise<{ id: string }>
}) {
  const { id } = await props.params

  return <ParticipantFaceAttendanceView trainingId={id} />
}
