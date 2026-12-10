import TrainingAssessmentsView from '@/views/trainer/trainings/workspace/assessments/TrainingAssessmentsView'

type PageProps = {
  params: Promise<{ trainingId: string }>
}

export default async function TrainerTrainingAssessmentsPage({ params }: PageProps) {
  const { trainingId } = await params

  return <TrainingAssessmentsView trainingId={trainingId} />
}
