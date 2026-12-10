'use client'

import Stack from '@mui/material/Stack'

import ChangePasswordForm from './ChangePasswordForm'
import PasswordHistoryCard from './PasswordHistoryCard'
import { usePasswordHistory } from '@/hooks/account/usePasswordHistory'

const ChangePasswordView = () => {
  const { items, loading, error, refresh } = usePasswordHistory(10)

  return (
    <Stack spacing={6}>
      <ChangePasswordForm onPasswordUpdated={refresh} />
      <PasswordHistoryCard items={items} loading={loading} error={error} />
    </Stack>
  )
}

export default ChangePasswordView
