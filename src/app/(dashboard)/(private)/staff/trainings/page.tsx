import AdminTrainings from '@/views/admin/trainings/list'
import { getServerMode } from '@core/utils/serverHelpers'
import { getTrainingData } from '@/app/server/actions'

const StaffTrainingsPage = async () => {
  const mode = await getServerMode()
  const data = await getTrainingData()

  return (
    <AdminTrainings
      mode={mode}
      trainingData={data?.trainings}
      readOnly
      basePath='/staff/trainings'
    />
  )
}

export default StaffTrainingsPage
