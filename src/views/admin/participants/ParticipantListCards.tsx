'use client'

// MUI Imports
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import Typography from '@mui/material/Typography'

// Component Imports
import CustomAvatar from '@core/components/mui/Avatar'

// Type Imports
import type { ParticipantListItemType } from '@/types/apps/participantTypes'

// Style Imports
import styles from './ParticipantListCards.module.css'

type ParticipantListCardsProps = {
  data?: ParticipantListItemType[] | null
}

const ParticipantListCards = ({ data = [] }: ParticipantListCardsProps) => {
  const list = data ?? []
  const total = list.length
  const pending = list.filter(p => p.verificationStatus === 'PENDING').length
  const verified = list.filter(p => p.verificationStatus === 'VERIFIED').length
  const rejected = list.filter(p => p.verificationStatus === 'REJECTED').length

  const cards = [
    {
      title: 'Total Peserta',
      value: total,
      icon: 'tabler-users',
      color: 'primary' as const,
      description: 'Seluruh akun peserta terdaftar'
    },
    {
      title: 'Belum Diverifikasi',
      value: pending,
      icon: 'tabler-user-exclamation',
      color: 'warning' as const,
      description: 'Baru daftar / menunggu verifikasi'
    },
    {
      title: 'Terverifikasi',
      value: verified,
      icon: 'tabler-user-check',
      color: 'success' as const,
      description: 'Akun peserta sudah terverifikasi'
    },
    {
      title: 'Ditolak',
      value: rejected,
      icon: 'tabler-user-x',
      color: 'info' as const,
      description: 'Verifikasi perlu perbaikan data'
    }
  ]

  return (
    <Grid container spacing={6}>
      {cards.map(card => (
        <Grid size={{ xs: 12, sm: 6, lg: 3 }} key={card.title}>
          <Card className={styles.card}>
            <span
              className={`${styles.accent} ${styles[`accent-${card.color}`]}`}
            />

            <CardContent className={styles.content}>
              <div className={styles.header}>
                <div
                  className={`${styles.iconWrapper} ${styles[`icon-${card.color}`]}`}
                >
                  <CustomAvatar
                    variant='rounded'
                    skin='light'
                    color={card.color}
                    size={46}
                    className={styles.avatar}
                  >
                    <i className={card.icon} />
                  </CustomAvatar>
                </div>

                <span
                  className={`${styles.iconArrow} ${styles[`arrow-${card.color}`]}`}
                >
                  <i className='tabler-arrow-up-right' />
                </span>
              </div>

              <div className={styles.body}>
                <Typography
                  variant='body2'
                  color='text.secondary'
                  className={styles.title}
                >
                  {card.title}
                </Typography>

                <Typography variant='h4' className={styles.value}>
                  {card.value}
                </Typography>

                <Typography
                  variant='caption'
                  color='text.secondary'
                  className={styles.description}
                >
                  {card.description}
                </Typography>
              </div>

              <div className={styles.footer}>
                <span
                  className={`${styles.dot} ${styles[`dot-${card.color}`]}`}
                />

                <Typography variant='caption' color='text.secondary'>
                  Data peserta
                </Typography>
              </div>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  )
}

export default ParticipantListCards
