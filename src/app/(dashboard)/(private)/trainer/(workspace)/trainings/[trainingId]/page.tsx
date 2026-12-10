// View Imports
import TrainingOverviewView from '@views/trainer/trainings/workspace/TrainingOverviewView'

type PageProps = {
  params: Promise<{ trainingId: string }>
}

const TrainerTrainingOverviewPage = async ({ params }: PageProps) => {
  const { trainingId } = await params

  return <TrainingOverviewView trainingId={trainingId} />
}

export default TrainerTrainingOverviewPage
