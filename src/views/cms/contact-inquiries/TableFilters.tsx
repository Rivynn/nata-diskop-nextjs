'use client'

// React Imports
import { useEffect, useState } from 'react'

// MUI Imports
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import MenuItem from '@mui/material/MenuItem'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'
import type { ContactInquiryItem, InquiryStatus } from './ContactInquiryTable'

type BanFilterOption = '' | 'BANNED' | 'ACTIVE'

type TableFiltersProps = {
  setData: (data: ContactInquiryItem[]) => void
  tableData?: ContactInquiryItem[]
}

const TableFilters = ({ setData, tableData }: TableFiltersProps) => {
  const [status, setStatus] = useState<InquiryStatus | ''>('')
  const [banFilter, setBanFilter] = useState<BanFilterOption>('')

  useEffect(() => {
    const filteredData = tableData?.filter(item => {
      if (status && item.status !== status) return false

      const itemIsBanned = Boolean(item.isBanned || item.bannedEmail || item.bannedIp)
      if (banFilter === 'BANNED' && !itemIsBanned) return false
      if (banFilter === 'ACTIVE' && itemIsBanned) return false

      return true
    })

    setData(filteredData || [])
  }, [status, banFilter, tableData, setData])

  return (
    <CardContent>
      <Grid container spacing={6}>
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <CustomTextField
            select
            fullWidth
            id='select-inquiry-status'
            value={status}
            onChange={e => setStatus(e.target.value as InquiryStatus | '')}
            slotProps={{
              select: {
                displayEmpty: true
              }
            }}
          >
            <MenuItem value=''>Semua Status</MenuItem>
            <MenuItem value='NEW'>Baru</MenuItem>
            <MenuItem value='READ'>Dibaca</MenuItem>
            <MenuItem value='REPLIED'>Ditindaklanjuti</MenuItem>
            <MenuItem value='ARCHIVED'>Diarsipkan</MenuItem>
            <MenuItem value='SPAM'>Spam</MenuItem>
          </CustomTextField>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <CustomTextField
            select
            fullWidth
            id='select-inquiry-ban-status'
            value={banFilter}
            onChange={e => setBanFilter(e.target.value as BanFilterOption)}
            slotProps={{
              select: {
                displayEmpty: true
              }
            }}
          >
            <MenuItem value=''>Semua Status Blokir</MenuItem>
            <MenuItem value='ACTIVE'>Tidak Diblokir</MenuItem>
            <MenuItem value='BANNED'>Diblokir (Banned)</MenuItem>
          </CustomTextField>
        </Grid>
      </Grid>
    </CardContent>
  )
}

export default TableFilters
