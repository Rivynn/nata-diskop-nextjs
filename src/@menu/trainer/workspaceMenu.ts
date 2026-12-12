// Type Imports
import type { VerticalMenuDataType } from '@/types/menuTypes'

export const getTrainerWorkspaceMenu = (trainingId: string): VerticalMenuDataType[] => {
  const basePath = `/trainer/trainings/${trainingId}`

  return [
    {
      label: 'Navigasi Utama',
      type: 'section',
      children: [
        {
          label: 'Daftar Kelas Pelatihan',
          href: '/trainer/trainings',
          icon: 'tabler-arrow-left'
        },
        {
          label: 'Beranda Pelatih',
          href: '/trainer',
          icon: 'tabler-layout-dashboard'
        }
      ]
    },
    {
      label: 'Pelaksanaan & Jadwal',
      type: 'section',
      children: [
        {
          label: 'Ringkasan Kelas',
          href: basePath,
          icon: 'tabler-info-circle'
        },
        {
          label: 'Jadwal & Materi Mengajar',
          href: `${basePath}/schedule`,
          icon: 'tabler-calendar-time'
        },
        {
          label: 'Sesi & Absensi Langsung',
          href: `${basePath}/sessions`,
          icon: 'tabler-user-check'
        },
        {
          label: 'Peserta Mengikuti',
          href: `${basePath}/participants`,
          icon: 'tabler-users'
        }
      ]
    },
    {
      label: 'Capaian & Evaluasi',
      type: 'section',
      children: [
        {
          label: 'Tugas & Pengumpulan',
          href: `${basePath}/tasks`,
          icon: 'tabler-checklist'
        },
        {
          label: 'Kuis & Arena',
          href: `${basePath}/quizzes`,
          icon: 'tabler-device-gamepad-2'
        },
        {
          label: 'Penilaian Peserta',
          href: `${basePath}/assessments`,
          icon: 'tabler-clipboard-check'
        },
        {
          label: 'Evaluasi Kelas',
          href: `${basePath}/evaluations`,
          icon: 'tabler-star'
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
          label: 'Pusat Bantuan',
          href: '/trainer/help',
          icon: 'tabler-help-circle'
        }
      ]
    }
  ]
}
