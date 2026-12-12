import QuizArenaManagementWorkspace from '@/views/quizzes/QuizArenaManagementWorkspace'

export default async function TrainerTrainingQuizzesPage({
  params
}: {
  params: Promise<{ trainingId: string }>
}) {
  const { trainingId } = await params

  return <QuizArenaManagementWorkspace trainingId={trainingId} />
}
