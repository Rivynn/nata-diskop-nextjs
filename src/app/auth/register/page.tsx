// Next Imports
import { Suspense } from 'react'

// Component Imports
import RegisterMultiSteps from '@views/auth/register-multi-steps/RegisterMultiSteps'

// Server Action Imports
import { getServerMode } from '@core/utils/serverHelpers'

const RegisterMultiStepsPage = async () => {
  // Vars
  const mode = await getServerMode()

  return (
    <Suspense fallback={null}>
      <RegisterMultiSteps mode={mode} />
    </Suspense>
  )
}

export default RegisterMultiStepsPage
