'use client'

// React Imports
import { useEffect, useMemo, useState } from 'react'

// MUI Imports
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import MenuItem from '@mui/material/MenuItem'

// Type Imports
import type { VendorStatus, VendorType } from '@/types/apps/vendorTypes'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'

const VendorTableFilters = ({
                              setData,
                              tableData
                            }: {
  setData: (data: VendorType[]) => void
  tableData?: VendorType[]
}) => {
  // States
  const [status, setStatus] = useState<VendorStatus | ''>('')
  const [sector, setSector] = useState<string>('')

  const sectorOptions = useMemo(() => {
    const uniqueSectors = new Set<string>()

    tableData?.forEach(item => {
      if (item.industrySector) uniqueSectors.add(item.industrySector)
    })

    return Array.from(uniqueSectors)
  }, [tableData])

  useEffect(() => {
    const filteredData = tableData?.filter(item => {
      const normalizedStatus = String(item.status ?? 'PENDING').toUpperCase()

      if (status && normalizedStatus !== status) return false
      if (sector && item.industrySector !== sector) return false

      return true
    })

    setData(filteredData || [])
  }, [status, sector, tableData, setData])

  return (
    <CardContent>
      <Grid container spacing={6}>
        {/* Status */}
        <Grid size={{ xs: 12, sm: 6 }}>
          <CustomTextField
            select
            fullWidth
            id='select-status'
            value={status}
            onChange={e => setStatus(e.target.value as VendorStatus | '')}
            slotProps={{
              select: {
                displayEmpty: true
              }
            }}
          >
            <MenuItem value=''>Semua Status</MenuItem>
            <MenuItem value='ACTIVE'>Aktif</MenuItem>
            <MenuItem value='PENDING'>Dalam Proses</MenuItem>
            <MenuItem value='INACTIVE'>Tidak Aktif</MenuItem>
            <MenuItem value='REJECTED'>Ditolak</MenuItem>
          </CustomTextField>
        </Grid>

        {/* Bidang Usaha */}
        <Grid size={{ xs: 12, sm: 6 }}>
          <CustomTextField
            select
            fullWidth
            id='select-sector'
            value={sector}
            onChange={e => setSector(e.target.value)}
            slotProps={{
              select: {
                displayEmpty: true
              }
            }}
          >
            <MenuItem value=''>Semua Bidang</MenuItem>
            {sectorOptions.map(item => (
              <MenuItem key={item} value={item}>
                {item}
              </MenuItem>
            ))}
          </CustomTextField>
        </Grid>
      </Grid>
    </CardContent>
  )
}

export default VendorTableFilters
