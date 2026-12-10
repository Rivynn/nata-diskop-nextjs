'use client'

import { useEffect, useMemo, useRef, useState } from 'react'

import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import MenuItem from '@mui/material/MenuItem'

import type {
  ParticipantListItemType,
  ParticipantVerificationLabel,
  UserAccountStatusLabel
} from '@/types/apps/participantTypes'

import CustomTextField from '@core/components/mui/TextField'

type TableFiltersProps = {
  setData: (data: ParticipantListItemType[]) => void
  tableData?: ParticipantListItemType[] | null
}

const TableFilters = ({ setData, tableData = [] }: TableFiltersProps) => {
  const list = useMemo(() => tableData ?? [], [tableData])
  const isMountedRef = useRef(false)

  const [verificationStatus, setVerificationStatus] = useState<
    ParticipantVerificationLabel | ''
  >('')
  const [userStatus, setUserStatus] = useState<UserAccountStatusLabel | ''>('')
  const [education, setEducation] = useState('')

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const educationOptions = useMemo(() => {
    return Array.from(
      new Set(
        list
          .map(p => p.education?.trim())
          .filter((val): val is string => Boolean(val))
      )
    ).sort((a, b) => a.localeCompare(b, 'id'))
  }, [list])

  useEffect(() => {
    if (!isMountedRef.current) return

    const filteredData = list.filter(item => {
      if (verificationStatus && item.verificationStatus !== verificationStatus) {
        return false
      }
      if (userStatus && item.userStatus !== userStatus) {
        return false
      }
      if (education && (item.education?.trim() ?? '') !== education) {
        return false
      }

      return true
    })

    setData(filteredData)
  }, [verificationStatus, userStatus, education, list, setData])

  return (
    <CardContent>
      <Grid container spacing={6}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <CustomTextField
            select
            fullWidth
            id='select-verification-status'
            label='Status Verifikasi'
            value={verificationStatus}
            onChange={e =>
              setVerificationStatus(
                e.target.value as ParticipantVerificationLabel | ''
              )
            }
            slotProps={{
              select: { displayEmpty: true }
            }}
          >
            <MenuItem value=''>Semua Verifikasi</MenuItem>
            <MenuItem value='PENDING'>Belum Diverifikasi</MenuItem>
            <MenuItem value='VERIFIED'>Terverifikasi</MenuItem>
            <MenuItem value='REJECTED'>Ditolak</MenuItem>
          </CustomTextField>
        </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <CustomTextField
            select
            fullWidth
            id='select-user-status'
            label='Status Akun'
            value={userStatus}
            onChange={e =>
              setUserStatus(e.target.value as UserAccountStatusLabel | '')
            }
            slotProps={{
              select: { displayEmpty: true }
            }}
          >
            <MenuItem value=''>Semua Akun</MenuItem>
            <MenuItem value='ACTIVE'>ACTIVE</MenuItem>
            <MenuItem value='PENDING'>PENDING</MenuItem>
            <MenuItem value='INACTIVE'>INACTIVE</MenuItem>
            <MenuItem value='SUSPENDED'>SUSPENDED</MenuItem>
          </CustomTextField>
        </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <CustomTextField
            select
            fullWidth
            id='select-participant-education'
            label='Pendidikan'
            value={education}
            onChange={e => setEducation(e.target.value)}
            slotProps={{
              select: { displayEmpty: true }
            }}
          >
            <MenuItem value=''>Semua Pendidikan</MenuItem>
            {educationOptions.map(option => (
              <MenuItem key={option} value={option}>
                {option}
              </MenuItem>
            ))}
          </CustomTextField>
        </Grid>
      </Grid>
    </CardContent>
  )
}

export default TableFilters
