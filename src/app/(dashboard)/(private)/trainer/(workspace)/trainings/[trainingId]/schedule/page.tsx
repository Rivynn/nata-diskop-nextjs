// View Imports
import TrainingScheduleView from '@views/trainer/trainings/workspace/TrainingScheduleView'

type PageProps = {
  params: Promise<{ trainingId: string }>
}

const TrainerTrainingSchedulePage = async ({ params }: PageProps) => {
  const { trainingId } = await params

  return <TrainingScheduleView trainingId={trainingId} />
}

export default TrainerTrainingSchedulePage
