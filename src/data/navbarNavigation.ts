import type { ShortcutsType } from '@components/layout/shared/ShortcutsDropdown'

export type NavPanelKey = 'admin' | 'staff' | 'trainer' | 'participant' | 'vendor'

export type NavSuggestionSection = {
  sectionLabel: string
  items: {
    label: string
    href: string
    icon: string
  }[]
}

export type NavSearchMenuItem = {
  id: string
  name: string
  url: string
  icon: string
  section: string
  keywords?: string
}

export function detectNavPanelFromPathname(pathname?: string | null): NavPanelKey {
  const clean = (pathname || '').trim().toLowerCase()
  if (clean === '/staff' || clean.startsWith('/staff/')) return 'staff'
  if (clean === '/trainer' || clean.startsWith('/trainer/')) return 'trainer'
  if (
    clean === '/participant' ||
    clean.startsWith('/participant/') ||
    clean === '/participants' ||
    clean.startsWith('/participants/')
  ) {
    return 'participant'
  }
  if (clean === '/vendor' || clean.startsWith('/vendor/')) return 'vendor'
  return 'admin'
}

export const SHORTCUTS_BY_PANEL: Record<NavPanelKey, ShortcutsType[]> = {
  admin: [
    {
      url: '/admin',
      icon: 'tabler-dashboard',
      title: 'Dashboard',
      subtitle: 'Ringkasan Sistem'
    },
    {
      url: '/admin/trainings',
      icon: 'tabler-school',
      title: 'Pelatihan',
      subtitle: 'Kelola & Cari Kelas'
    },
    {
      url: '/admin/participants',
      icon: 'tabler-user-scan',
      title: 'Profil Peserta',
      subtitle: 'Detail & Verifikasi'
    },
    {
      url: '/admin/users',
      icon: 'tabler-users-group',
      title: 'Seluruh Pengguna',
      subtitle: 'Semua Akun & Role'
    },
    {
      url: '/admin/registrations',
      icon: 'tabler-clipboard-check',
      title: 'Pendaftaran',
      subtitle: 'Verifikasi Pendaftar'
    },
    {
      url: '/admin/certificates',
      icon: 'tabler-certificate',
      title: 'Sertifikat',
      subtitle: 'Terbit & Kelola'
    },
    {
      url: '/admin/trainings/schedules',
      icon: 'tabler-calendar',
      title: 'Jadwal Pelatihan',
      subtitle: 'Agenda Kelas'
    },
    {
      url: '/admin/chat',
      icon: 'tabler-message-circle',
      title: 'Chat & Grup',
      subtitle: 'Komunikasi Langsung'
    },
    {
      url: '/admin/announcements',
      icon: 'tabler-speakerphone',
      title: 'Pengumuman',
      subtitle: 'Siaran Kelas & Global'
    }
  ],
  staff: [
    {
      url: '/staff',
      icon: 'tabler-dashboard',
      title: 'Dashboard',
      subtitle: 'Ringkasan Operasional'
    },
    {
      url: '/staff/trainings',
      icon: 'tabler-school',
      title: 'Pelatihan',
      subtitle: 'Lihat Program & Kelas'
    },
    {
      url: '/staff/participants',
      icon: 'tabler-user-scan',
      title: 'Profil Peserta',
      subtitle: 'Kelengkapan & Dokumen'
    },
    {
      url: '/staff/users',
      icon: 'tabler-users-group',
      title: 'Seluruh Pengguna',
      subtitle: 'Profil Semua Akun'
    },
    {
      url: '/staff/registrations',
      icon: 'tabler-clipboard-check',
      title: 'Pendaftaran',
      subtitle: 'Verifikasi Pendaftar'
    },
    {
      url: '/staff/attendances',
      icon: 'tabler-calendar-check',
      title: 'Kehadiran',
      subtitle: 'Pantau Absensi'
    },
    {
      url: '/staff/assessments',
      icon: 'tabler-award',
      title: 'Penilaian',
      subtitle: 'Rekap Evaluasi'
    },
    {
      url: '/staff/certificates',
      icon: 'tabler-certificate',
      title: 'Sertifikat',
      subtitle: 'Penerbitan Sertifikat'
    },
    {
      url: '/staff/chat',
      icon: 'tabler-message-circle',
      title: 'Chat & Grup',
      subtitle: 'Komunikasi Langsung'
    },
    {
      url: '/staff/announcements',
      icon: 'tabler-speakerphone',
      title: 'Pengumuman',
      subtitle: 'Broadcast Pengumuman Kelas'
    }
  ],
  trainer: [
    {
      url: '/trainer',
      icon: 'tabler-dashboard',
      title: 'Dashboard',
      subtitle: 'Beranda Pelatih'
    },
    {
      url: '/trainer/trainings',
      icon: 'tabler-school',
      title: 'Pelatihan Saya',
      subtitle: 'Kelas Diampu'
    },
    {
      url: '/trainer/schedules',
      icon: 'tabler-calendar',
      title: 'Jadwal Mengajar',
      subtitle: 'Agenda Sesi'
    },
    {
      url: '/trainer/evaluations',
      icon: 'tabler-star',
      title: 'Evaluasi Kelas',
      subtitle: 'Umpan Balik Peserta'
    },
    {
      url: '/trainer/certificates',
      icon: 'tabler-certificate',
      title: 'Sertifikat',
      subtitle: 'Kelulusan Peserta'
    },
    {
      url: '/trainer/chat',
      icon: 'tabler-message-circle',
      title: 'Chat Kelas',
      subtitle: 'Grup & Pesan'
    },
    {
      url: '/trainer/announcements',
      icon: 'tabler-speakerphone',
      title: 'Pengumuman Kelas',
      subtitle: 'Info Jadwal & Sesi'
    }
  ],
  participant: [
    {
      url: '/participant',
      icon: 'tabler-dashboard',
      title: 'Dashboard',
      subtitle: 'Beranda Peserta'
    },
    {
      url: '/participant/catalog',
      icon: 'tabler-compass',
      title: 'Cari Pelatihan',
      subtitle: 'Katalog & Daftar'
    },
    {
      url: '/participant/trainings',
      icon: 'tabler-school',
      title: 'Pelatihan Saya',
      subtitle: 'Materi & Tugas'
    },
    {
      url: '/participant/profile',
      icon: 'tabler-user-check',
      title: 'Profil & Dokumen',
      subtitle: 'Biodata & KTP'
    },
    {
      url: '/participant/registrations',
      icon: 'tabler-clipboard-list',
      title: 'Pendaftaran',
      subtitle: 'Status Pengajuan'
    },
    {
      url: '/participant/certificates',
      icon: 'tabler-certificate',
      title: 'Sertifikat',
      subtitle: 'Unduh Sertifikat'
    },
    {
      url: '/participant/chat',
      icon: 'tabler-message-circle',
      title: 'Chat & Grup',
      subtitle: 'Diskusi Pelatihan'
    },
    {
      url: '/participant/announcements',
      icon: 'tabler-speakerphone',
      title: 'Pengumuman',
      subtitle: 'Info Kelas & Sistem'
    },
    {
      url: '/participant/history',
      icon: 'tabler-history',
      title: 'Riwayat Pelatihan',
      subtitle: 'Catatan Belajar'
    }
  ],
  vendor: [
    {
      url: '/vendor',
      icon: 'tabler-dashboard',
      title: 'Dashboard Mitra',
      subtitle: 'Ringkasan Kemitraan'
    },
    {
      url: '/vendor/graduates',
      icon: 'tabler-trophy',
      title: 'Lulusan Terbaik',
      subtitle: 'Rekap & Penyaluran'
    },
    {
      url: '/vendor/trainings',
      icon: 'tabler-school',
      title: 'Pelatihan',
      subtitle: 'Monitoring Kelas'
    },
    {
      url: '/vendor/instructors',
      icon: 'tabler-chalkboard',
      title: 'Instruktur Mitra',
      subtitle: 'Performa & Rating'
    },
    {
      url: '/vendor/mou',
      icon: 'tabler-file-certificate',
      title: 'Dokumen MoU',
      subtitle: 'Masa Berlaku Kerja Sama'
    },
    {
      url: '/vendor/chat',
      icon: 'tabler-message-circle',
      title: 'Chat & Grup',
      subtitle: 'Komunikasi DISKOP'
    }
  ]
}

export const DEFAULT_SUGGESTIONS_BY_PANEL: Record<NavPanelKey, NavSuggestionSection[]> = {
  admin: [
    {
      sectionLabel: 'Akses Cepat',
      items: [
        { label: 'Dashboard Admin', href: '/admin', icon: 'tabler-dashboard' },
        { label: 'Daftar Pelatihan', href: '/admin/trainings', icon: 'tabler-school' },
        { label: 'Profil & Data Peserta', href: '/admin/participants', icon: 'tabler-user-scan' },
        { label: 'Seluruh Pengguna', href: '/admin/users', icon: 'tabler-users-group' }
      ]
    },
    {
      sectionLabel: 'Manajemen & SDM',
      items: [
        { label: 'Pelatih / Instruktur', href: '/admin/instructors', icon: 'tabler-chalkboard' },
        { label: 'Pegawai', href: '/admin/employees', icon: 'tabler-briefcase' },
        { label: 'Mitra / Vendor', href: '/admin/partners', icon: 'tabler-building-store' },
        { label: 'Role & Permission', href: '/admin/access/roles', icon: 'tabler-shield-lock' }
      ]
    },
    {
      sectionLabel: 'Operasional',
      items: [
        { label: 'Pendaftaran Pelatihan', href: '/admin/registrations', icon: 'tabler-clipboard-check' },
        { label: 'Jadwal Pelatihan', href: '/admin/trainings/schedules', icon: 'tabler-calendar' },
        { label: 'Kehadiran', href: '/admin/attendances', icon: 'tabler-calendar-check' },
        { label: 'Sertifikat', href: '/admin/certificates', icon: 'tabler-certificate' }
      ]
    },
    {
      sectionLabel: 'Komunikasi & Sistem',
      items: [
        { label: 'Chat & Grup Pelatihan', href: '/admin/chat', icon: 'tabler-message-circle' },
        { label: 'Laporan Terpadu', href: '/admin/reports', icon: 'tabler-chart-bar' },
        { label: 'Aktivitas Pengguna', href: '/admin/access/activity', icon: 'tabler-history' },
        { label: 'Pengaturan Integrasi', href: '/admin/settings', icon: 'tabler-settings' }
      ]
    }
  ],
  staff: [
    {
      sectionLabel: 'Akses Cepat Pegawai',
      items: [
        { label: 'Dashboard Pegawai', href: '/staff', icon: 'tabler-dashboard' },
        { label: 'Lihat Pelatihan', href: '/staff/trainings', icon: 'tabler-school' },
        { label: 'Profil & Data Peserta', href: '/staff/participants', icon: 'tabler-user-scan' },
        { label: 'Pendaftaran Pelatihan', href: '/staff/registrations', icon: 'tabler-clipboard-check' }
      ]
    },
    {
      sectionLabel: 'Operasional',
      items: [
        { label: 'Jadwal Pelatihan', href: '/staff/trainings/schedules', icon: 'tabler-calendar' },
        { label: 'Kehadiran', href: '/staff/attendances', icon: 'tabler-calendar-check' },
        { label: 'Penilaian', href: '/staff/assessments', icon: 'tabler-award' },
        { label: 'Penerbitan Sertifikat', href: '/staff/certificates', icon: 'tabler-certificate' }
      ]
    },
    {
      sectionLabel: 'Laporan & Komunikasi',
      items: [
        { label: 'Chat & Grup Pelatihan', href: '/staff/chat', icon: 'tabler-message-circle' },
        { label: 'Laporan Peserta', href: '/staff/reports/participants', icon: 'tabler-report' },
        { label: 'Laporan Sertifikat', href: '/staff/reports/certificates', icon: 'tabler-certificate-2' },
        { label: 'Pengaturan Akun', href: '/staff/account', icon: 'tabler-settings' }
      ]
    }
  ],
  trainer: [
    {
      sectionLabel: 'Menu Pelatih',
      items: [
        { label: 'Dashboard Pelatih', href: '/trainer', icon: 'tabler-dashboard' },
        { label: 'Pelatihan Saya', href: '/trainer/trainings', icon: 'tabler-school' },
        { label: 'Jadwal Mengajar', href: '/trainer/schedules', icon: 'tabler-calendar' },
        { label: 'Evaluasi Peserta', href: '/trainer/evaluations', icon: 'tabler-star' }
      ]
    },
    {
      sectionLabel: 'Lainnya',
      items: [
        { label: 'Sertifikat Peserta', href: '/trainer/certificates', icon: 'tabler-certificate' },
        { label: 'Riwayat Mengajar', href: '/trainer/history', icon: 'tabler-history' },
        { label: 'Chat & Grup Kelas', href: '/trainer/chat', icon: 'tabler-message-circle' }
      ]
    }
  ],
  participant: [
    {
      sectionLabel: 'Menu Peserta',
      items: [
        { label: 'Dashboard Peserta', href: '/participant', icon: 'tabler-dashboard' },
        { label: 'Cari & Daftar Pelatihan', href: '/participant/catalog', icon: 'tabler-compass' },
        { label: 'Pelatihan Saya', href: '/participant/trainings', icon: 'tabler-school' },
        { label: 'Lengkapi Profil & Dokumen', href: '/participant/profile', icon: 'tabler-user-check' }
      ]
    },
    {
      sectionLabel: 'Riwayat & Bantuan',
      items: [
        { label: 'Status Pendaftaran', href: '/participant/registrations', icon: 'tabler-clipboard-list' },
        { label: 'Sertifikat Saya', href: '/participant/certificates', icon: 'tabler-certificate' },
        { label: 'Chat & Grup Pelatihan', href: '/participant/chat', icon: 'tabler-message-circle' },
        { label: 'Riwayat Pelatihan', href: '/participant/history', icon: 'tabler-history' }
      ]
    }
  ],
  vendor: [
    {
      sectionLabel: 'Portal Mitra Vendor',
      items: [
        { label: 'Dashboard Mitra', href: '/vendor', icon: 'tabler-dashboard' },
        { label: 'Pelatihan Kolaborasi', href: '/vendor/trainings', icon: 'tabler-school' },
        { label: 'Monitoring Instruktur', href: '/vendor/instructors', icon: 'tabler-chalkboard' },
        { label: 'Rekap & Lulusan Terbaik', href: '/vendor/graduates', icon: 'tabler-trophy' },
        { label: 'Profil & Dokumen MoU', href: '/vendor/mou', icon: 'tabler-file-certificate' },
        { label: 'Chat & Grup', href: '/vendor/chat', icon: 'tabler-message-circle' }
      ]
    }
  ]
}

export const SEARCHABLE_MENUS_BY_PANEL: Record<NavPanelKey, NavSearchMenuItem[]> = Object.fromEntries(
  (Object.keys(DEFAULT_SUGGESTIONS_BY_PANEL) as NavPanelKey[]).map(panel => [
    panel,
    DEFAULT_SUGGESTIONS_BY_PANEL[panel].flatMap(sec =>
      sec.items.map((item, idx) => ({
        id: `${panel}-${sec.sectionLabel}-${idx}`,
        name: item.label,
        url: item.href,
        icon: item.icon,
        section: sec.sectionLabel,
        keywords: `${item.label} ${sec.sectionLabel} ${item.href}`
      }))
    )
  ])
) as Record<NavPanelKey, NavSearchMenuItem[]>
