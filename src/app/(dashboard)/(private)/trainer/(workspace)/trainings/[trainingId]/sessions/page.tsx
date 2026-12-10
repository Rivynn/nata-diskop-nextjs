// View Imports
import TrainingSessionsView from '@views/trainer/trainings/workspace/TrainingSessionsView'

type PageProps = {
  params: Promise<{ trainingId: string }>
}

const TrainerTrainingSessionsPage = async ({ params }: PageProps) => {
  const { trainingId } = await params

  return <TrainingSessionsView trainingId={trainingId} />
}

export default TrainerTrainingSessionsPage
