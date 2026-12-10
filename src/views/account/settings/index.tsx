'use client'

import { Suspense, useEffect, useState } from 'react'
import type { ReactElement, SyntheticEvent } from 'react'

import { useSearchParams } from 'next/navigation'

// MUI Imports
import Grid from '@mui/material/Grid2'
import Tab from '@mui/material/Tab'
import TabContext from '@mui/lab/TabContext'
import TabPanel from '@mui/lab/TabPanel'

// Component Imports
import CustomTabList from '@core/components/mui/TabList'

type AccountSettingsProps = {
  tabContentList: {
    [key: string]: ReactElement
  }
}

const AccountSettingsInner = ({ tabContentList }: AccountSettingsProps) => {
  const searchParams = useSearchParams()
  const requestedTab = searchParams.get('tab')

  const [activeTab, setActiveTab] = useState(
    requestedTab && tabContentList[requestedTab] ? requestedTab : 'profile'
  )

  useEffect(() => {
    if (requestedTab && tabContentList[requestedTab]) {
      setActiveTab(requestedTab)
    }
  }, [requestedTab, tabContentList])

  const handleChange = (_event: SyntheticEvent, value: string) => {
    setActiveTab(value)
  }

  return (
    <TabContext value={activeTab}>
      <Grid container spacing={6}>
        {/* TABS */}
        <Grid size={{ xs: 12 }}>
          <CustomTabList onChange={handleChange} variant='scrollable' pill='true'>
            <Tab
              label='Profil'
              icon={<i className='tabler-user' />}
              iconPosition='start'
              value='profile'
            />

            <Tab
              label='Keamanan'
              icon={<i className='tabler-lock' />}
              iconPosition='start'
              value='security'
            />

            <Tab
              label='Integrasi'
              icon={<i className='tabler-plug-connected' />}
              iconPosition='start'
              value='integrations'
            />

            {tabContentList.signature && (
              <Tab
                label='Tanda Tangan'
                icon={<i className='tabler-signature' />}
                iconPosition='start'
                value='signature'
              />
            )}

            {tabContentList.faceId && (
              <Tab
                label='Face ID (Opsional)'
                icon={<i className='tabler-face-id' />}
                iconPosition='start'
                value='faceId'
              />
            )}
          </CustomTabList>
        </Grid>

        {/* TAB CONTENT */}
        <Grid size={{ xs: 12 }}>
          <TabPanel value={activeTab} className='p-0'>
            {tabContentList[activeTab] ?? tabContentList.profile}
          </TabPanel>
        </Grid>
      </Grid>
    </TabContext>
  )
}

const AccountSettings = (props: AccountSettingsProps) => {
  return (
    <Suspense fallback={null}>
      <AccountSettingsInner {...props} />
    </Suspense>
  )
}

export default AccountSettings
