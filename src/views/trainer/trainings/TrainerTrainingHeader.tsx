'use client'

// MUI Imports
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import InputAdornment from '@mui/material/InputAdornment'
import Chip from '@mui/material/Chip'

// Type Imports
import type { Mode } from '@core/types'

type Props = {
  mode: Mode
  searchValue: string
  setSearchValue: (value: string) => void
  totalCount: number
  ongoingCount: number
}

const TrainerTrainingHeader = ({
                                 searchValue,
                                 setSearchValue,
                                 totalCount,
                                 ongoingCount
                               }: Props) => {
  return (
    <Card>
      <CardContent className='flex flex-wrap items-center justify-between gap-4'>
        <div className='flex flex-col gap-1'>
          <div className='flex items-center gap-2.5 flex-wrap'>
            <Typography variant='h5'>Pelatihan yang Diampu</Typography>
            <Chip size='small' variant='tonal' color='primary' label={`${totalCount} Kelas`} />
            <Chip size='small' variant='tonal' color='success' label={`${ongoingCount} Berlangsung`} />
          </div>
          <Typography variant='body2' color='text.secondary'>
            Pilih kelas pelatihan untuk membuka workspace sesi, absensi, peserta, penilaian, dan sertifikat.
          </Typography>
        </div>

        <TextField
          size='small'
          placeholder='Cari nama, kode, atau batch kelas...'
          value={searchValue}
          onChange={e => setSearchValue(e.target.value)}
          sx={{ minWidth: { xs: '100%', sm: 280 } }}
          InputProps={{
            startAdornment: (
              <InputAdornment position='start'>
                <i className='tabler-search text-lg text-textSecondary' />
              </InputAdornment>
            )
          }}
        />
      </CardContent>
    </Card>
  )
}

export default TrainerTrainingHeader
