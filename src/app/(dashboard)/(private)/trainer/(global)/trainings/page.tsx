// View Imports
import TrainerTrainingList from '@views/trainer/trainings/TrainerTrainingList'

// Util Imports
import { getMode } from '@core/utils/serverHelpers'

const TrainerTrainingsPage = async () => {
  const mode = await getMode()

  return <TrainerTrainingList mode={mode} />
}

export default TrainerTrainingsPage
