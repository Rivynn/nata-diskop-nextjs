const staffMenu = [
  {
    label: 'Dashboard',
    type: 'section',
    children: [
      {
        label: 'Dashboard',
        href: '/staff',
        icon: 'tabler-dashboard'
      },
      {
        label: 'Pesan & Grup',
        href: '/staff/chat',
        icon: 'tabler-messages'
      },
      {
        label: 'Pengumuman',
        href: '/staff/announcements',
        icon: 'tabler-speakerphone'
      }
    ]
  },

  {
    label: 'Manajemen',
    type: 'section',
    children: [
      {
        label: 'Pelatihan',
        icon: 'tabler-school',
        children: [
          {
            label: 'Daftar Pelatihan',
            href: '/staff/trainings'
          },
          {
            label: 'Jadwal',
            href: '/staff/trainings/schedules'
          },
          {
            label: 'Kuis & Arena',
            href: '/staff/quizzes'
          }
        ]
      },
      {
        label: 'Peserta & Pengguna',
        icon: 'tabler-users',
        children: [
          {
            label: 'Semua Peserta',
            href: '/staff/participants',
            badgeKey: 'pendingParticipants',
            badgeColor: 'error'
          },
          {
            label: 'Semua Pengguna',
            href: '/staff/users'
          },
          {
            label: 'Pendaftaran',
            href: '/staff/registrations',
            badgeKey: 'pendingRegistrations',
            badgeColor: 'error'
          },
          {
            label: 'Kehadiran',
            href: '/staff/attendances'
          },
          {
            label: 'Penilaian',
            href: '/staff/assessments'
          },
          {
            label: 'Sertifikat',
            href: '/staff/certificates'
          }
        ]
      }
    ]
  },

  {
    label: 'Laporan',
    type: 'section',
    children: [
      {
        label: 'Laporan',
        icon: 'tabler-printer',
        children: [
          {
            label: 'Laporan Pelatihan',
            href: '/staff/reports/trainings'
          },
          {
            label: 'Laporan Peserta',
            href: '/staff/reports/participants'
          },
          {
            label: 'Laporan Pendaftaran',
            href: '/staff/reports/registrations'
          },
          {
            label: 'Laporan Kehadiran',
            href: '/staff/reports/attendances'
          },
          {
            label: 'Laporan Penilaian',
            href: '/staff/reports/assessments'
          },
          {
            label: 'Laporan Sertifikat',
            href: '/staff/reports/certificates'
          }
        ]
      }
    ]
  }
]

export default staffMenu
