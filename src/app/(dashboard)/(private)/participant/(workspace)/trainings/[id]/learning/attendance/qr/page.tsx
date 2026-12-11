import { Suspense } from 'react'

import ParticipantQrAttendanceView from '@/views/participant/learning/attendance/ParticipantQrAttendanceView'

export default async function ParticipantLearningQrAttendancePage(props: {
  params: Promise<{ id: string }>
}) {
  const { id } = await props.params

  return (
    <Suspense fallback={null}>
      <ParticipantQrAttendanceView trainingId={id} />
    </Suspense>
  )
}
