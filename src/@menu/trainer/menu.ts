// Type Imports
import type { VerticalMenuDataType } from '@/types/menuTypes'

// @ts-ignore
const trainerMenu: VerticalMenuDataType[] = [
  {
    label: 'Dashboard',
    type: 'section',
    children: [
      {
        label: 'Dashboard',
        href: '/trainer',
        icon: 'tabler-dashboard'
      },
      {
        label: 'Pengumuman',
        href: '/trainer/announcements',
        icon: 'tabler-speakerphone'
      }
    ]
  },
  {
    label: 'Pengajaran',
    type: 'section',
    children: [
      {
        label: 'Pelatihan Saya',
        href: '/trainer/trainings',
        icon: 'tabler-school',
        badgeKey: 'activeTrainings',
        badgeColor: 'primary'
      },
      {
        label: 'Jadwal Mengajar',
        href: '/trainer/schedules',
        icon: 'tabler-calendar-event'
      },
      {
        label: 'Antrean Tugas',
        href: '/trainer/tasks',
        icon: 'tabler-checklist',
        badgeKey: 'pendingTasks',
        badgeColor: 'warning'
      }
    ]
  },
  {
    label: 'Rekap & Kinerja',
    type: 'section',
    children: [
      {
        label: 'Riwayat Mengajar',
        href: '/trainer/history',
        icon: 'tabler-history'
      },
      {
        label: 'Rating & Evaluasi',
        href: '/trainer/evaluations',
        icon: 'tabler-star'
      },
      {
        label: 'Rekap Sertifikat',
        href: '/trainer/certificates',
        icon: 'tabler-certificate'
      },
      {
        label: 'Pesan & Grup',
        href: '/trainer/chat',
        icon: 'tabler-messages'
      }
    ]
  },
  {
    label: 'Akun',
    type: 'section',
    children: [
      {
        label: 'Profil Akun',
        href: '/trainer/account',
        icon: 'tabler-user-circle'
      },
      {
        label: 'Pengaturan',
        href: '/trainer/account/settings',
        icon: 'tabler-settings'
      },
      {
        label: 'Ubah Password',
        href: '/trainer/account/change-password',
        icon: 'tabler-key'
      },
      {
        label: 'Pusat Bantuan',
        href: '/trainer/help',
        icon: 'tabler-help-circle'
      }
    ]
  }
]

export default trainerMenu
