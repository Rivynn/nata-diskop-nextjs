'use client'

// MUI Imports
import Grid from '@mui/material/Grid2'

// Type Imports
import type { UserDataType } from '@components/card-statistics/HorizontalWithSubtitle'
import type { TrainerTrainingParticipantsPayload } from '@/services/trainer/training-participants.service'

// Component Imports
import HorizontalWithSubtitle from '@components/card-statistics/HorizontalWithSubtitle'

type Props = {
  summary?: TrainerTrainingParticipantsPayload['summary']
  quota?: number
}

const ParticipantCards = ({ summary, quota }: Props) => {
  const total = summary?.totalParticipants ?? 0
  const active = summary?.attendedOrCompleted ?? 0
  const passed = summary?.passedCount ?? 0
  const certs = summary?.issuedCertificatesCount ?? 0

  const cards: UserDataType[] = [
    {
      title: 'Total Peserta',
      stats: total.toLocaleString('id-ID'),
      avatarIcon: 'tabler-users',
      avatarColor: 'primary',
      trend: 'positive',
      trendNumber: quota ? `${quota} kuota` : 'Terdaftar',
      subtitle: 'Peserta pada pelatihan ini'
    },
    {
      title: 'Aktif / Tuntas',
      stats: active.toLocaleString('id-ID'),
      avatarIcon: 'tabler-user-check',
      avatarColor: 'success',
      trend: 'positive',
      trendNumber: total > 0 ? `${Math.round((active / total) * 100)}%` : '0%',
      subtitle: 'Mengikuti atau menuntaskan kelas'
    },
    {
      title: 'Lulus Evaluasi',
      stats: passed.toLocaleString('id-ID'),
      avatarIcon: 'tabler-award',
      avatarColor: 'info',
      trend: 'positive',
      trendNumber: total > 0 ? `${Math.round((passed / total) * 100)}%` : '0%',
      subtitle: 'Memenuhi batas nilai kelulusan'
    },
    {
      title: 'Sertifikat Terbit',
      stats: certs.toLocaleString('id-ID'),
      avatarIcon: 'tabler-certificate',
      avatarColor: 'warning',
      trend: 'positive',
      trendNumber: certs > 0 ? 'Aktif' : 'Belum',
      subtitle: 'Sertifikat peserta diterbitkan'
    }
  ]

  return (
    <Grid container spacing={6}>
      {cards.map((item, i) => (
        <Grid key={i} size={{ xs: 12, sm: 6, md: 3 }}>
          <HorizontalWithSubtitle {...item} />
        </Grid>
      ))}
    </Grid>
  )
}

export default ParticipantCards
