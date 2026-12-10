import Button from '@mui/material/Button'

import type { ChildrenType } from '@core/types'

import LayoutWrapper from '@layouts/LayoutWrapper'
import VerticalLayout from '@layouts/VerticalLayout'
import HorizontalLayout from '@layouts/HorizontalLayout'

import Providers from '@components/Providers'
import Navigation from '@components/layout/vertical/Navigation'
import Header from '@components/layout/horizontal/Header'
import Navbar from '@components/layout/vertical/Navbar'
import VerticalFooter from '@components/layout/vertical/Footer'
import HorizontalFooter from '@components/layout/horizontal/Footer'
import ScrollToTop from '@core/components/scroll-to-top'

import ChatButton from '@/components/chat/ChatButton'

import { getParticipantWorkspaceMenu } from '@/@menu/participant/participantWorkspaceMenu'

import { getMode, getSystemMode } from '@core/utils/serverHelpers'

type ParticipantTrainingWorkspaceLayoutProps = ChildrenType & {
  params: Promise<{ id: string }>
}

const ParticipantTrainingWorkspaceLayout = async (
  props: ParticipantTrainingWorkspaceLayoutProps
) => {
  const { children, params } = props
  const { id } = await params

  const direction = 'ltr'
  const mode = await getMode()
  const systemMode = await getSystemMode()
  const workspaceMenu = getParticipantWorkspaceMenu(id)

  return (
    <Providers direction={direction}>
      <LayoutWrapper
        systemMode={systemMode}
        verticalLayout={
          <VerticalLayout
            navigation={<Navigation mode={mode} menuData={workspaceMenu} />}
            navbar={<Navbar />}
            footer={<VerticalFooter />}
          >
            {children}
          </VerticalLayout>
        }
        horizontalLayout={
          <HorizontalLayout header={<Header />} footer={<HorizontalFooter />}>
            {children}
          </HorizontalLayout>
        }
      />

      {/* Floating Chat Button */}
      <ChatButton />

      {/* Scroll To Top */}
      <ScrollToTop className='mui-fixed'>
        <Button
          variant='contained'
          className='is-10 bs-10 rounded-full p-0 min-is-0 flex items-center justify-center'
        >
          <i className='tabler-arrow-up' />
        </Button>
      </ScrollToTop>
    </Providers>
  )
}

export default ParticipantTrainingWorkspaceLayout
