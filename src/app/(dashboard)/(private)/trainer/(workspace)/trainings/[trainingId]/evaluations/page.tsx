import TrainingEvaluationsView from '@/views/trainer/trainings/workspace/TrainingEvaluationsView'

type PageProps = {
  params: Promise<{ trainingId: string }>
}

export default async function TrainerTrainingEvaluationsPage({ params }: PageProps) {
  const { trainingId } = await params

  return <TrainingEvaluationsView trainingId={trainingId} />
}
