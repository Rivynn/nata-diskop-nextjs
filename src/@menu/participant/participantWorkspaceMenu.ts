// Type Imports
import type { VerticalMenuDataType } from '@/types/menuTypes'

export const getParticipantWorkspaceMenu = (trainingId: string): VerticalMenuDataType[] => {
  const basePath = `/participant/trainings/${trainingId}`
  const learningPath = `${basePath}/learning`

  return [
    {
      label: 'Menu Utama',
      type: 'section',
      children: [
        {
          label: 'Pelatihan Saya',
          href: '/participant/trainings',
          icon: 'tabler-arrow-left'
        },
        {
          label: 'Dashboard',
          href: '/participant',
          icon: 'tabler-layout-dashboard'
        }
      ]
    },
    {
      label: 'Ruang Kelas',
      type: 'section',
      children: [
        {
          label: 'Info Pelatihan',
          href: basePath,
          icon: 'tabler-info-circle'
        },
        {
          label: 'Materi & Pembelajaran',
          href: learningPath,
          icon: 'tabler-book-2'
        },
        {
          label: 'Jadwal Sesi',
          href: `${learningPath}/schedule`,
          icon: 'tabler-calendar-time'
        },
        {
          label: 'Absensi',
          href: `${learningPath}/attendance`,
          icon: 'tabler-qrcode'
        },
        {
          label: 'Tugas & Projek',
          href: `${learningPath}/tasks`,
          icon: 'tabler-checklist'
        },
        {
          label: 'Kuis & Arena',
          href: `${learningPath}/quizzes`,
          icon: 'tabler-device-gamepad-2'
        }
      ]
    },
    {
      label: 'Nilai & Sertifikat',
      type: 'section',
      children: [
        {
          label: 'Nilai & Kelulusan',
          href: `${learningPath}/assessments`,
          icon: 'tabler-clipboard-check'
        },
        {
          label: 'Ulasan Pelatih',
          href: `${learningPath}/evaluations`,
          icon: 'tabler-star'
        },
        {
          label: 'Sertifikat',
          href: `${learningPath}/certificate`,
          icon: 'tabler-certificate'
        },
        {
          label: 'Survei Alumni',
          href: `${learningPath}/post-training`,
          icon: 'tabler-briefcase'
        }
      ]
    }
  ]
}
