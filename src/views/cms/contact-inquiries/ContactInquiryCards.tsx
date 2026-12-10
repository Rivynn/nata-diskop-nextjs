'use client'

// MUI Imports
import Grid from '@mui/material/Grid2'

// Type Imports
import type { UserDataType } from '@components/card-statistics/HorizontalWithSubtitle'

// Component Imports
import HorizontalWithSubtitle from '@components/card-statistics/HorizontalWithSubtitle'
import type { ContactInquiryItem } from './ContactInquiryTable'

type ContactInquiryCardsProps = {
  inquiries: ContactInquiryItem[]
}

const ContactInquiryCards = ({ inquiries }: ContactInquiryCardsProps) => {
  const totalCount = inquiries.length
  const newCount = inquiries.filter(item => item.status === 'NEW').length
  const readCount = inquiries.filter(item => item.status === 'READ').length
  const repliedCount = inquiries.filter(item => item.status === 'REPLIED').length
  const archivedCount = inquiries.filter(item => item.status === 'ARCHIVED').length

  const cards: UserDataType[] = [
    {
      title: 'Total Pesan',
      stats: totalCount.toLocaleString('id-ID'),
      avatarIcon: 'tabler-mail',
      avatarColor: 'primary',
      trend: 'positive',
      trendNumber: `${archivedCount} arsip`,
      subtitle: 'Pesan dari form Contact Us'
    },
    {
      title: 'Pesan Baru',
      stats: newCount.toLocaleString('id-ID'),
      avatarIcon: 'tabler-mail-exclamation',
      avatarColor: 'info',
      trend: newCount > 0 ? 'negative' : 'positive',
      trendNumber: newCount > 0 ? 'Perlu cek' : 'Bersih',
      subtitle: 'Belum dibaca atau ditinjau'
    },
    {
      title: 'Sudah Dibaca',
      stats: readCount.toLocaleString('id-ID'),
      avatarIcon: 'tabler-mail-opened',
      avatarColor: 'warning',
      trend: 'positive',
      trendNumber: 'Proses',
      subtitle: 'Menunggu tindak lanjut'
    },
    {
      title: 'Ditindaklanjuti',
      stats: repliedCount.toLocaleString('id-ID'),
      avatarIcon: 'tabler-circle-check',
      avatarColor: 'success',
      trend: 'positive',
      trendNumber: 'Selesai',
      subtitle: 'Sudah direspons tim'
    }
  ]

  return (
    <Grid container spacing={6}>
      {cards.map((item, index) => (
        <Grid key={index} size={{ xs: 12, sm: 6, md: 3 }}>
          <HorizontalWithSubtitle {...item} />
        </Grid>
      ))}
    </Grid>
  )
}

export default ContactInquiryCards
