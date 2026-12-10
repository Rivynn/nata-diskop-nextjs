import { Suspense } from 'react'

import AccountSettings from '@views/account/settings'
import Profile from '@views/account/settings/profile/Profile'
import Security from '@views/account/settings/security/Security'
import Integrations from '@views/account/settings/integration/Integrations'
import ParticipantFaceRegisterView from '@/views/participant/face/ParticipantFaceRegisterView'

const ParticipantAccountSettingsPage = () => {
  return (
    <Suspense fallback={null}>
      <AccountSettings
        tabContentList={{
          profile: <Profile />,
          security: <Security />,
          integrations: <Integrations />,
          faceId: <ParticipantFaceRegisterView embedded />
        }}
      />
    </Suspense>
  )
}

export default ParticipantAccountSettingsPage
