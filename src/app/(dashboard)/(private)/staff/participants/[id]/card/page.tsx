import Preview from '@/views/participants/card/Preview'

type StaffParticipantCardPageProps = {
  params: Promise<{
    id: string
  }>
}

const StaffParticipantCardPage = async ({
  params
}: StaffParticipantCardPageProps) => {
  const { id } = await params

  return <Preview participantId={id} backBasePath='/staff/participants' />
}

export default StaffParticipantCardPage
