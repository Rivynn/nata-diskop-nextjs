'use client'

import { useMemo } from 'react'

import Grid from '@mui/material/Grid2'
import Alert from '@mui/material/Alert'
import LinearProgress from '@mui/material/LinearProgress'

import type { UsersType } from '@/types/apps/userTypes'

// Hook Imports
import { useAdminManagement } from '@/hooks/admin/useAdminManagement'
import AdminListCards from './AdminListCards'
import AdminListTable from './AdminListTable'

type Props = {
  adminData?: UsersType[]
  primaryAdminId?: string | number | null
  currentUserId?: string | number | null
}

const AdminList = ({
                     primaryAdminId,
                     currentUserId
                   }: Props) => {
  const {
    admins,
    setAdmins,
    activePrimaryId,
    isLoading,
    error
  } = useAdminManagement({
    primaryAdminId,
    currentUserId,
  })

  const resolvedCurrentUserId = useMemo(() => {
    if (currentUserId !== undefined && currentUserId !== null && String(currentUserId).trim() !== '') {
      return currentUserId
    }

    if (typeof window !== 'undefined') {
      const globalUser = (
        window as unknown as {
          __CURRENT_USER__?: { id?: string | number }
          __USER__?: { id?: string | number }
        }
      ).__CURRENT_USER__ ?? (window as unknown as { __USER__?: { id?: string | number } }).__USER__

      if (globalUser?.id !== undefined && globalUser?.id !== null) {
        return globalUser.id
      }
    }

    return null
  }, [currentUserId])

  return (
    <Grid container spacing={6}>
      {/* =====================================================
          PAGE HEADER
      ===================================================== */}

      <Grid size={{ xs: 12 }}>
        <div className='flex flex-col gap-1'>
          <h4 className='text-[24px] font-semibold leading-[1.4]'>
            Administrator
          </h4>

          <p className='text-[15px] text-textSecondary'>
            Kelola akun administrator dan akses pengelolaan sistem DISKOP.
          </p>
        </div>

        {isLoading && <LinearProgress className='mt-3' />}

        {error && (
          <Alert severity='error' className='mt-3'>
            {error}
          </Alert>
        )}
      </Grid>

      {/* =====================================================
          STATISTICS
      ===================================================== */}

      <Grid size={{ xs: 12 }}>
        <AdminListCards adminData={admins} />
      </Grid>

      {/* =====================================================
          TABLE
      ===================================================== */}

      <Grid size={{ xs: 12 }}>
        <AdminListTable
          adminData={admins}
          primaryAdminId={activePrimaryId}
          currentUserId={resolvedCurrentUserId}
          onDataChange={setAdmins}
        />
      </Grid>
    </Grid>
  )
}

export default AdminList
