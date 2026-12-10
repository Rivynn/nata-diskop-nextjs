'use client'

import Link from 'next/link'

import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'

type Props = {
  mode: 'create' | 'edit'
  employeeId?: string
  submitting?: boolean
  loadingInitial?: boolean
  onSubmit?: () => Promise<void> | void
}

const EmployeeFormHeader = ({
                              mode,
                              employeeId,
                              submitting = false,
                              loadingInitial = false,
                              onSubmit
                            }: Props) => {
  const isEdit = mode === 'edit'

  return (
    <div className='flex flex-wrap sm:items-center justify-between max-sm:flex-col gap-6'>
      <div>
        <Typography variant='h4' className='mbe-1'>
          {isEdit ? 'Edit Pegawai' : 'Tambah Pegawai'}
        </Typography>

        <Typography variant='body2' color='text.secondary'>
          {isEdit
            ? 'Perbarui data akun, profil, kepegawaian, dan dokumen pegawai.'
            : 'Tambahkan data pegawai baru beserta informasi kepegawaian dan dokumennya.'}
        </Typography>
      </div>

      <div className='flex flex-wrap max-sm:flex-col gap-4'>
        <Button
          component={Link}
          href={
            isEdit && employeeId
              ? `/admin/employees/${employeeId}`
              : '/admin/employees'
          }
          variant='tonal'
          color='secondary'
          disabled={submitting}
        >
          Kembali
        </Button>

        <Button
          variant='contained'
          disabled={submitting || loadingInitial || !onSubmit}
          startIcon={
            submitting ? <CircularProgress size={16} color='inherit' /> : undefined
          }
          onClick={() => {
            if (onSubmit) void onSubmit()
          }}
        >
          {submitting
            ? 'Menyimpan...'
            : isEdit
              ? 'Simpan Perubahan'
              : 'Simpan Pegawai'}
        </Button>
      </div>
    </div>
  )
}

export default EmployeeFormHeader
