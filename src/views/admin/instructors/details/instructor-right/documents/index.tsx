'use client'

import { useState } from 'react'

import Grid from '@mui/material/Grid2'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'

import type { UseInstructorDetailsReturn } from '@/hooks/instructor/useInstructorDetails'

import DocumentCard from './DocumentCard'

type Props = {
  instructorId: string
  detailsState?: UseInstructorDetailsReturn
}

const Documents = ({ instructorId, detailsState }: Props) => {
  const [uploadTriggerKey, setUploadTriggerKey] = useState(0)

  return (
    <Grid container spacing={6}>
      <Grid size={{ xs: 12 }}>
        <div className='flex flex-wrap items-center justify-between gap-4'>
          <div className='flex flex-col gap-1'>
            <Typography variant='h5'>Dokumen Pelatih</Typography>
            <Typography variant='body2' color='text.secondary'>
              Kelola dokumen identitas, pendidikan, sertifikasi, dan lampiran pendukung pelatih.
            </Typography>
          </div>

          <Button
            variant='contained'
            startIcon={<i className='tabler-plus' />}
            onClick={() => setUploadTriggerKey(prev => prev + 1)}
          >
            Tambah Dokumen
          </Button>
        </div>
      </Grid>

      <Grid size={{ xs: 12 }}>
        <DocumentCard
          instructorId={instructorId}
          detailsState={detailsState}
          uploadTriggerKey={uploadTriggerKey}
        />
      </Grid>
    </Grid>
  )
}

export default Documents
