import TrainingParticipantsView from '@/views/trainer/trainings/workspace/participants/TrainingParticipantsView'

type PageProps = {
  params: Promise<{ trainingId: string }>
}

export default async function TrainerTrainingParticipantsPage({ params }: PageProps) {
  const { trainingId } = await params

  return <TrainingParticipantsView trainingId={trainingId} />
}
