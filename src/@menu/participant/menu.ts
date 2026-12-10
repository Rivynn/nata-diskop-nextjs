// Type Imports
import type { VerticalMenuDataType } from '@/types/menuTypes'

// @ts-ignore
const participantMenu: VerticalMenuDataType[] = [
  {
    label: 'Dashboard',
    type: 'section',
    children: [
      {
        label: 'Dashboard',
        href: '/participant',
        icon: 'tabler-dashboard'
      },
      {
        label: 'Pengumuman',
        href: '/participant/announcements',
        icon: 'tabler-speakerphone'
      }
    ]
  },
  {
    label: 'Pendaftaran',
    type: 'section',
    children: [
      {
        label: 'Cari Pelatihan',
        href: '/participant/catalog',
        icon: 'tabler-compass'
      },
      {
        label: 'Pendaftaran Saya',
        href: '/participant/registrations',
        icon: 'tabler-file-description',
        badgeKey: 'activeRegistration',
        badgeColor: 'warning'
      }
    ]
  },
  {
    label: 'Pelatihan',
    type: 'section',
    children: [
      {
        label: 'Pelatihan Saya',
        href: '/participant/trainings',
        icon: 'tabler-school',
        badgeKey: 'activeTrainings',
        badgeColor: 'primary'
      },
      {
        label: 'Riwayat',
        href: '/participant/history',
        icon: 'tabler-history'
      },
      {
        label: 'Sertifikat',
        href: '/participant/certificates',
        icon: 'tabler-certificate'
      },
      {
        label: 'Pesan & Grup',
        href: '/participant/chat',
        icon: 'tabler-messages'
      }
    ]
  }
]

export default participantMenu
