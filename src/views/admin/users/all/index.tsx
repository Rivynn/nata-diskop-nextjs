'use client'

// MUI Imports
import Grid from '@mui/material/Grid2'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'

// Hook Imports
import { useAdminUsers } from '@/hooks/admin/useAdminUsers'

// Type Imports
import type { UsersType } from '@/types/apps/userTypes'

// Component Imports
import UserListTable from './UserListTable'
import UserListCards from './UserListCards'

const UserList = ({ userData }: { userData?: UsersType[] }) => {
  const {
    users,
    setUsers,
    stats,
    errorMessage,
    refetchUsers,
    createUser,
    patchUser,
    removeUser
  } = useAdminUsers(userData as unknown as any)

  return (
    <Grid container spacing={6}>
      {errorMessage && (
        <Grid size={{ xs: 12 }}>
          <Alert
            severity='error'
            action={
              <Button color='inherit' size='small' onClick={refetchUsers}>
                Muat Ulang
              </Button>
            }
          >
            {errorMessage}
          </Alert>
        </Grid>
      )}

      <Grid size={{ xs: 12 }}>
        <UserListCards stats={stats} />
      </Grid>

      <Grid size={{ xs: 12 }}>
        <UserListTable
          tableData={users as unknown as UsersType[]}
          onDataChange={setUsers as unknown as (data: UsersType[]) => void}
          onCreateUser={createUser as any}
          onPatchUser={patchUser}
          onRemoveUser={removeUser}
        />
      </Grid>
    </Grid>
  )
}

export default UserList
