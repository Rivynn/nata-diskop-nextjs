'use client'

// React Imports
import { useEffect, useState } from 'react'

// MUI Imports
import Button from '@mui/material/Button'
import MenuItem from '@mui/material/MenuItem'
import InputAdornment from '@mui/material/InputAdornment'
import type { TextFieldProps } from '@mui/material/TextField'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'

const DebouncedInput = ({
                          value: initialValue,
                          onChange,
                          debounce = 350,
                          ...props
                        }: {
  value: string | number
  onChange: (value: string | number) => void
  debounce?: number
} & Omit<TextFieldProps, 'onChange'>) => {
  const [value, setValue] = useState(initialValue)

  useEffect(() => {
    setValue(initialValue)
  }, [initialValue])

  useEffect(() => {
    const t = setTimeout(() => onChange(value), debounce)
    return () => clearTimeout(t)
  }, [value, debounce, onChange])

  return (
    <CustomTextField
      {...props}
      value={value}
      onChange={e => setValue(e.target.value)}
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position='start'>
              <i className='tabler-search text-lg text-textSecondary' />
            </InputAdornment>
          ),
          ...(props.slotProps?.input ?? {})
        }
      }}
    />
  )
}

type MaterialTableFiltersProps = {
  globalFilter: string
  onGlobalFilterChange: (value: string) => void
  sessionFilter: string
  onSessionFilterChange: (value: string) => void
  pageSize: number
  onPageSizeChange: (size: number) => void
  loading?: boolean
  onRefresh?: () => Promise<void> | void
}

const MaterialTableFilters = ({
                                globalFilter,
                                onGlobalFilterChange,
                                sessionFilter,
                                onSessionFilterChange,
                                pageSize,
                                onPageSizeChange,
                                loading = false,
                                onRefresh
                              }: MaterialTableFiltersProps) => {
  return (
    <div className='flex justify-between flex-col items-start md:flex-row md:items-center p-6 border-bs gap-4'>
      <div className='flex gap-3 items-center flex-wrap'>
        <CustomTextField
          select
          size='small'
          value={pageSize}
          onChange={e => onPageSizeChange(Number(e.target.value))}
          className='max-sm:is-full sm:is-[82px]'
        >
          <MenuItem value={10}>10</MenuItem>
          <MenuItem value={25}>25</MenuItem>
          <MenuItem value={50}>50</MenuItem>
        </CustomTextField>

        <CustomTextField
          select
          size='small'
          value={sessionFilter}
          onChange={e => onSessionFilterChange(e.target.value)}
          className='max-sm:is-full sm:is-[170px]'
          slotProps={{
            select: {
              displayEmpty: true
            }
          }}
        >
          <MenuItem value='ALL'>Semua Sesi</MenuItem>
          <MenuItem value='WITH_SESSIONS'>Punya Sesi</MenuItem>
          <MenuItem value='EMPTY_SESSIONS'>Belum Ada Sesi</MenuItem>
        </CustomTextField>

        {onRefresh && (
          <Button
            size='small'
            variant='outlined'
            color='secondary'
            startIcon={<i className='tabler-refresh' />}
            onClick={() => void onRefresh()}
            disabled={loading}
          >
            Muat Ulang
          </Button>
        )}
      </div>

      <DebouncedInput
        size='small'
        value={globalFilter ?? ''}
        onChange={v => onGlobalFilterChange(String(v))}
        placeholder='Cari pelatihan, batch, atau pelatih...'
        className='max-sm:is-full sm:is-[280px]'
      />
    </div>
  )
}

export default MaterialTableFilters
