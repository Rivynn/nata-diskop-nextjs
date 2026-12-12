const adminMenu = [
  {
    label: 'Dashboard',
    type: 'section',
    children: [
      {
        label: 'Dashboard',
        href: '/admin',
        icon: 'tabler-dashboard'
      },
      {
        label: 'Pesan & Grup',
        href: '/admin/chat',
        icon: 'tabler-messages'
      },
      {
        label: 'Pengumuman',
        href: '/admin/announcements',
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
            label: 'Semua Pelatihan',
            href: '/admin/trainings'
          },
          {
            label: 'Tambah Pelatihan',
            href: '/admin/trainings/create'
          },
          {
            label: 'Kategori',
            href: '/admin/trainings/categories'
          },
          {
            label: 'Jadwal',
            href: '/admin/trainings/schedules'
          },
          {
            label: 'Materi',
            href: '/admin/materials'
          },
          {
            label: 'Kuis & Arena',
            href: '/admin/quizzes'
          }
        ]
      },
      {
        label: 'Peserta',
        icon: 'tabler-users',
        children: [
          {
            label: 'Semua Peserta',
            href: '/admin/participants',
            badgeKey: 'pendingParticipants',
            badgeColor: 'error'
          },
          {
            label: 'Pendaftaran',
            href: '/admin/registrations',
            badgeKey: 'pendingRegistrations',
            badgeColor: 'error'
          },
          {
            label: 'Kehadiran',
            href: '/admin/attendances'
          },
          {
            label: 'Penilaian',
            href: '/admin/assessments'
          },
          {
            label: 'Sertifikat',
            href: '/admin/certificates'
          }
        ]
      },
      {
        label: 'SDM Pelatihan',
        icon: 'tabler-chalkboard',
        children: [
          {
            label: 'Pelatih',
            href: '/admin/instructors'
          },
          {
            label: 'Tambah Pelatih',
            href: '/admin/instructors/create'
          },
          {
            label: 'Keahlian',
            href: '/admin/instructors/expertise'
          },
          {
            label: 'Pegawai',
            href: '/admin/employees'
          },
          {
            label: 'Tambah Pegawai',
            href: '/admin/employees/create'
          }
        ]
      },
      {
        label: 'Akun & Pengguna',
        icon: 'tabler-user-cog',
        children: [
          {
            label: 'Semua Pengguna',
            href: '/admin/users'
          },
          {
            label: 'Administrator',
            href: '/admin/users/admin'
          },
        ]
      }
    ]
  },
  {
    label: 'Mitra / Perusahaan',
    type: 'section',
    children: [
      {
        label: 'Perusahaan',
        href: '/admin/vendors',
        icon: 'tabler-building-community'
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
            href: '/admin/reports/trainings'
          },
          {
            label: 'Laporan Peserta',
            href: '/admin/reports/participants'
          },
          {
            label: 'Laporan Pendaftaran',
            href: '/admin/reports/registrations'
          },
          {
            label: 'Laporan Kehadiran',
            href: '/admin/reports/attendances'
          },
          {
            label: 'Laporan Penilaian',
            href: '/admin/reports/assessments'
          },
          {
            label: 'Laporan Kelulusan',
            href: '/admin/reports/graduations'
          },
          {
            label: 'Laporan Sertifikat',
            href: '/admin/reports/certificates'
          },
          {
            label: 'Laporan Pasca Pelatihan',
            href: '/admin/reports/post-training'
          },
          {
            label: 'Laporan Rekapitulasi',
            href: '/admin/reports/recap'
          }
        ]
      }
    ]
  },
  {
    label: 'Konten CMS',
    type: 'section',
    children: [
      {
        label: 'Landing Page',
        icon: 'tabler-layout-grid',
        children: [
          {
            label: 'Pengaturan & Section',
            href: '/admin/cms/landing-page'
          },
          {
            label: 'Hero & Keunggulan',
            href: '/admin/cms/hero-trust'
          },
          {
            label: 'Pelatihan & Promosi',
            href: '/admin/cms/trainings-showcase'
          },
          {
            label: 'Alur, Statistik & FAQ',
            href: '/admin/cms/journey-faq'
          },
          {
            label: 'NataTa & NataTih',
            href: '/admin/cms/mobile-apps'
          }
        ]
      },
      {
        label: 'Pesan Masuk',
        icon: 'tabler-message-2',
        href: '/admin/cms/contact-inquiries',
        badgeKey: 'contactInquiries',
        badgeColor: 'error'
      }
    ]
  },
  {
    label: 'Sistem',
    type: 'section',
    children: [
      {
        label: 'Akses & Keamanan',
        icon: 'tabler-shield-lock',
        children: [
          {
            label: 'Role',
            href: '/admin/access/roles'
          },
          {
            label: 'Permission',
            href: '/admin/access/permissions'
          },
          {
            label: 'Sesi Aktif',
            href: '/admin/access/sessions'
          },
          {
            label: 'Aktivitas Pengguna',
            href: '/admin/access/activity'
          }
        ]
      },
      {
        label: 'Pengaturan',
        icon: 'tabler-settings',
        children: [
          {
            label: 'Umum',
            href: '/admin/settings/general'
          },
          {
            label: 'Notifikasi',
            href: '/admin/settings/notifications'
          },
          {
            label: 'Integrasi',
            href: '/admin/settings/integrations'
          }
        ]
      }
    ]
  }
]

export default adminMenu
