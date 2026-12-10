'use client'

import Link from 'next/link'

import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'

import type { UseInstructorFormReturn } from '@/hooks/instructor/useInstructorForm'

type Props = {
  form: UseInstructorFormReturn
}

const InstructorFormHeader = ({ form }: Props) => {
  const { isEdit, instructorId, submitting, submitForm } = form

  return (
    <div className='flex flex-wrap sm:items-center justify-between max-sm:flex-col gap-6'>
      <div>
        <Typography variant='h4' className='mbe-1'>
          {isEdit ? 'Edit Pelatih' : 'Tambah Pelatih'}
        </Typography>

        <Typography color='text.secondary'>
          {isEdit
            ? 'Perbarui data dan informasi tenaga pelatih.'
            : 'Tambahkan data tenaga pelatih baru ke dalam sistem DISKOP.'}
        </Typography>
      </div>

      <div className='flex flex-wrap max-sm:flex-col gap-4'>
        <Button
          component={Link}
          href={isEdit && instructorId ? `/admin/instructors/${instructorId}` : '/admin/instructors'}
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
          {submitting
            ? 'Menyimpan...'
            : isEdit
              ? 'Simpan Perubahan'
              : 'Simpan Pelatih'}
        </Button>
      </div>
    </div>
  )
}

export default InstructorFormHeader
