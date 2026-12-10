const vendorMenu = [
  {
    label: 'Utama',
    type: 'section',
    children: [
      {
        label: 'Dashboard Mitra',
        href: '/vendor',
        icon: 'tabler-dashboard'
      },
      {
        label: 'Pesan & Grup',
        href: '/vendor/chat',
        icon: 'tabler-messages'
      }
    ]
  },
  {
    label: 'Monitoring & Penyaluran',
    type: 'section',
    children: [
      {
        label: 'Pelatihan Kolaborasi',
        href: '/vendor/trainings',
        icon: 'tabler-school'
      },
      {
        label: 'Monitoring Instruktur',
        href: '/vendor/instructors',
        icon: 'tabler-chalkboard'
      },
      {
        label: 'Rekap & Lulusan Terbaik',
        href: '/vendor/graduates',
        icon: 'tabler-trophy'
      }
    ]
  },
  {
    label: 'Kemitraan',
    type: 'section',
    children: [
      {
        label: 'Profil & Dokumen MoU',
        href: '/vendor/mou',
        icon: 'tabler-file-certificate'
      }
    ]
  },
  {
    label: 'Akun',
    type: 'section',
    children: [
      {
        label: 'Profil Akun',
        href: '/vendor/account',
        icon: 'tabler-user-circle'
      },
      {
        label: 'Pengaturan',
        href: '/vendor/account/settings',
        icon: 'tabler-settings'
      }
    ]
  }
]

export default vendorMenu
