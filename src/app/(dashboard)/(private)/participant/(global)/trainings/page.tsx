import { getServerMode } from '@core/utils/serverHelpers'
import ParticipantTrainingList from '@/views/participant/trainings/ParticipantTrainingList'

const ParticipantTrainingsPage = async () => {
  const mode = await getServerMode()

  return <ParticipantTrainingList mode={mode} />
}

export default ParticipantTrainingsPage
