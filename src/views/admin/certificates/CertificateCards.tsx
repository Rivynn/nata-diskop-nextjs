import Grid from '@mui/material/Grid2'

import type { UserDataType } from '@components/card-statistics/HorizontalWithSubtitle'
import HorizontalWithSubtitle from '@components/card-statistics/HorizontalWithSubtitle'
import type { CertificateStats } from '@/services/certificate.service'

type CertificateCardsProps = {
  stats: CertificateStats
}

const CertificateCards = ({ stats }: CertificateCardsProps) => {
  const cards: UserDataType[] = [
    {
      title: 'Total Sertifikat',
      stats: String(stats.total),
      avatarIcon: 'tabler-certificate',
      avatarColor: 'primary',
      trend: 'positive',
      trendNumber: '0%',
      subtitle: 'Seluruh penerbitan'
    },
    {
      title: 'Sudah Terbit',
      stats: String(stats.issued),
      avatarIcon: 'tabler-file-check',
      avatarColor: 'success',
      trend: 'positive',
      trendNumber: '0%',
      subtitle: 'Aktif dan sah'
    },
    {
      title: 'Menunggu Terbit',
      stats: String(stats.pending),
      avatarIcon: 'tabler-clock',
      avatarColor: 'warning',
      trend: 'negative',
      trendNumber: '0%',
      subtitle: 'Butuh tindakan admin'
    },
    {
      title: 'Dibatalkan',
      stats: String(stats.revoked),
      avatarIcon: 'tabler-file-x',
      avatarColor: 'error',
      trend: 'negative',
      trendNumber: '0%',
      subtitle: 'Dicabut / dibatalkan'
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

export default CertificateCards
