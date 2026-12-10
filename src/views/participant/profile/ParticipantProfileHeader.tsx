'use client'

import Link from 'next/link'

import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'

import type { UseParticipantProfileFormReturn } from '@/hooks/participant/useParticipantProfileForm'

type Props = {
  form: UseParticipantProfileFormReturn
}

const ParticipantProfileHeader = ({ form }: Props) => {
  const { submitting, submitForm } = form

  return (
    <div className='flex flex-wrap sm:items-center justify-between max-sm:flex-col gap-6'>
      <div>
        <Typography variant='h4' className='mbe-1'>
          Lengkapi Biodata Peserta
        </Typography>
        <Typography color='text.secondary'>
          Perbarui identitas pribadi, domisili bertahap, latar belakang usaha/pekerjaan, dan dokumen peserta.
        </Typography>
      </div>

      <div className='flex flex-wrap max-sm:flex-col gap-4'>
        <Button
          component={Link}
          href='/participant'
          variant='tonal'
          color='secondary'
          disabled={submitting}
        >
          Kembali
        </Button>

        <Button
          variant='contained'
          disabled={submitting}
          onClick={() => void submitForm()}
          startIcon={
            submitting ? (
              <CircularProgress size={16} color='inherit' />
            ) : (
              <i className='tabler-device-floppy' />
            )
          }
        >
          {submitting ? 'Menyimpan...' : 'Simpan Biodata'}
        </Button>
      </div>
    </div>
  )
}

export default ParticipantProfileHeader
