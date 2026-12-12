import TrainingAssignmentsWorkspace from '@/views/trainer/trainings/workspace/tasks/TrainingAssignmentsWorkspace'

export default async function TrainerTrainingTasksPage({
  params
}: {
  params: Promise<{ trainingId: string }>
}) {
  const { trainingId } = await params

  return <TrainingAssignmentsWorkspace trainingId={trainingId} />
}
