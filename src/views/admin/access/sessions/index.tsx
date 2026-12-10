'use client'

import { useEffect } from 'react'

import Grid from '@mui/material/Grid2'
import Typography from '@mui/material/Typography'
import Skeleton from '@mui/material/Skeleton'
import Swal from 'sweetalert2'

import SessionCards from './SessionCards'
import SessionsTable from './SessionsTable'
import { useSessions } from '@/hooks/account/useSessions'

import type { SessionType } from './types'

const Sessions = () => {
  const {
    sessions,
    setSessions,
    isLoading,
    errorMessage,
    terminateSession
  } = useSessions()

  useEffect(() => {
    if (!errorMessage) return

    Swal.fire({
      title: 'Gagal Memproses',
      text: errorMessage,
      icon: 'error',
      confirmButtonText: 'Mengerti'
    })
  }, [errorMessage])

  const handleTerminate = (
    session: SessionType
  ) => {
    Swal.fire({
      title: 'Putuskan sesi ini?',
      html: `
        <div style="font-size:14px;line-height:1.6">
          Sesi <strong>${session.user.name}</strong>
          akan dikeluarkan dari perangkat tersebut.
        </div>
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText:
        'Putuskan Sesi',
      cancelButtonText: 'Batal',
      reverseButtons: true
    }).then(async result => {
      if (!result.isConfirmed) return

      const ok = await terminateSession(session)

      if (!ok) return

      Swal.fire({
        title: 'Sesi Diputuskan',
        text: `Sesi ${session.user.name} berhasil diputuskan.`,
        icon: 'success',
        confirmButtonText:
          'Mengerti'
      })
    })
  }

  return (
    <Grid container spacing={6}>
      {/* Header */}
      <Grid size={{ xs: 12 }}>
        <Typography
          variant='h4'
          className='mbe-1'
        >
          Sesi Pengguna
        </Typography>

        <Typography
          color='text.secondary'
        >
          Pantau perangkat dan sesi login
          pengguna yang sedang terhubung
          ke sistem DISKOP.
        </Typography>
      </Grid>

      {/* Summary */}
      <Grid size={{ xs: 12 }}>
        {isLoading && sessions.length === 0 ? (
          <Grid container spacing={6}>
            {Array.from({ length: 4 }).map((_, idx) => (
              <Grid size={{ xs: 12, sm: 6, lg: 3 }} key={idx}>
                <Skeleton variant='rounded' height={135} />
              </Grid>
            ))}
          </Grid>
        ) : (
          <SessionCards
            sessions={sessions}
          />
        )}
      </Grid>

      {/* Table */}
      <Grid size={{ xs: 12 }}>
        {isLoading && sessions.length === 0 ? (
          <Skeleton variant='rounded' height={380} />
        ) : (
          <SessionsTable
            data={sessions}
            onDataChange={
              setSessions
            }
            onTerminate={
              handleTerminate
            }
          />
        )}
      </Grid>
    </Grid>
  )
}

export default Sessions
