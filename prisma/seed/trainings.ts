import { fakerID_ID as faker } from '@faker-js/faker'

import {
  TrainingHistoryAction,
  TrainingLevel,
  TrainingMaterialType,
  TrainingMethod,
  TrainingSessionStatus,
  TrainingStatus,
  type PrismaClient
} from '@/generated/prisma/client'

type GradeRangeSeed = {
  id: string
  label: string
  min: number
  max: number
}

type MaterialSeedItem = {
  order: number
  type: TrainingMaterialType
  title: string
  description?: string | null
  instructorName: string
  startTime: string
  endTime: string
}

type SessionSeedItem = {
  sessionNumber: number
  title: string
  description?: string | null
  sessionDate: Date
  location?: string | null
  status: TrainingSessionStatus
  materials: MaterialSeedItem[]
}

type TrainingSeedItem = {
  code: string
  slug: string
  categorySlug: string
  vendorCode?: string | null
  title: string
  shortDescription: string
  description: string
  level: TrainingLevel
  method: TrainingMethod
  targetAudience: string
  competencies: string[]
  tags: string[]
  benefits: string[]
  requirements: string[]
  status: TrainingStatus
  startDate: Date
  endDate: Date
  registrationStart: Date
  registrationEnd: Date
  quota: number
  minParticipants: number
  coverUrl: string | null
  bannerUrl: string | null
  bannerDescription: string
  promotionDescription: string
  isPublished: boolean
  isFeatured: boolean
  assessmentEnabled: boolean
  passingScore: number
  gradeRanges: GradeRangeSeed[]
  certificateEnabled: boolean
  certificateNote: string
  sessions: SessionSeedItem[]
}

const DEFAULT_GRADE_RANGES: GradeRangeSeed[] = [
  { id: 'A', label: 'A', min: 85, max: 100 },
  { id: 'B+', label: 'B+', min: 80, max: 84 },
  { id: 'B', label: 'B', min: 75, max: 79 },
  { id: 'C+', label: 'C+', min: 70, max: 74 },
  { id: 'C', label: 'C', min: 60, max: 69 },
  { id: 'D', label: 'D', min: 50, max: 59 },
  { id: 'E', label: 'E', min: 0, max: 49 }
]

const getDurationMinutes = (startTime: string, endTime: string) => {
  const [sh, sm] = startTime.split(':').map(Number)
  const [eh, em] = endTime.split(':').map(Number)

  if ([sh, sm, eh, em].some(Number.isNaN)) return 0

  return Math.max(0, eh * 60 + em - (sh * 60 + sm))
}

const toSlug = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

const mapTrainingToSessionStatus = (status: TrainingStatus): TrainingSessionStatus => {
  if (status === TrainingStatus.COMPLETED) return TrainingSessionStatus.COMPLETED
  if (status === TrainingStatus.ONGOING) return TrainingSessionStatus.ONGOING

  return TrainingSessionStatus.SCHEDULED
}

const BASE_TRAININGS: TrainingSeedItem[] = [
  {
    code: 'TRG-2026-01',
    slug: 'pengembangan-aplikasi-web-rest-api-batch-1',
    categorySlug: 'teknologi-digital',
    vendorCode: 'VND-BJB-001',
    title: 'Pengembangan Aplikasi Web & REST API — Batch 1',
    shortDescription:
      'Pelatihan intensif merancang aplikasi web modern, arsitektur REST API, dan pengelolaan basis data.',
    description:
      'Pelatihan perancangan aplikasi web modern, arsitektur API, dan pengelolaan basis data relasional untuk kebutuhan sistem informasi.',
    level: TrainingLevel.INTERMEDIATE,
    method: TrainingMethod.HYBRID,
    targetAudience: 'Staf IT, pengembang pemula, dan tenaga teknis di Banjarbaru & sekitarnya.',
    competencies: ['Pemrograman Web', 'Pengelolaan Basis Data', 'Analisis Data'],
    tags: ['Teknologi', 'Digital', 'Menengah', 'Sertifikasi', 'Hybrid'],
    benefits: [
      'Mampu merancang endpoint REST API yang terstruktur',
      'Memahami relasi tabel dan optimasi query dasar',
      'Mendapatkan sertifikat kelulusan program'
    ],
    requirements: [
      'Memahami dasar logika pemrograman atau HTML/CSS/JS',
      'Membawa laptop dengan koneksi internet stabil'
    ],
    status: TrainingStatus.COMPLETED,
    startDate: new Date('2026-08-05T08:00:00.000Z'),
    endDate: new Date('2026-08-14T17:00:00.000Z'),
    registrationStart: new Date('2026-07-15T00:00:00.000Z'),
    registrationEnd: new Date('2026-08-02T23:59:59.000Z'),
    quota: 30,
    minParticipants: 10,
    coverUrl: '/images/trainings/cover-web-api.png',
    bannerUrl: '/images/trainings/banner-web-api.png',
    bannerDescription:
      'Bangun aplikasi web & REST API siap pakai bersama instruktur berpengalaman.',
    promotionDescription:
      'Tingkatkan keterampilan pengembangan aplikasi web modern melalui praktik langsung studi kasus dan pendampingan teknis.',
    isPublished: true,
    isFeatured: true,
    assessmentEnabled: true,
    passingScore: 75,
    gradeRanges: DEFAULT_GRADE_RANGES,
    certificateEnabled: true,
    certificateNote:
      'Diberikan kepada peserta dengan kehadiran minimal 80% dan nilai akhir >= 75.',
    sessions: [
      {
        sessionNumber: 1,
        title: 'Sesi 1 — Arsitektur Web & Perancangan REST API',
        description:
          'Memahami alur request-response, status HTTP, validasi data, dan struktur API.',
        sessionDate: new Date('2026-08-05T08:00:00.000Z'),
        location: 'Laboratorium Komputer — Banjarbaru',
        status: TrainingSessionStatus.COMPLETED,
        materials: [
          {
            order: 1,
            type: TrainingMaterialType.TOPIC,
            title: 'Konsep Arsitektur Klien-Server & HTTP',
            description: 'Dasar protokol HTTP, metode REST, dan format JSON.',
            instructorName: 'Ahmad Fauzan',
            startTime: '08:30',
            endTime: '10:30'
          },
          {
            order: 2,
            type: TrainingMaterialType.BREAK,
            title: 'ISHOMA',
            description: 'Istirahat, sholat, dan makan siang.',
            instructorName: '-',
            startTime: '12:00',
            endTime: '13:00'
          },
          {
            order: 3,
            type: TrainingMaterialType.TOPIC,
            title: 'Perancangan Endpoint & Validasi Payload',
            description: 'Praktik menyusun kontrak API dan penanganan error.',
            instructorName: 'Herman Saputra',
            startTime: '13:00',
            endTime: '15:00'
          }
        ]
      },
      {
        sessionNumber: 2,
        title: 'Sesi 2 — Integrasi Basis Data & Keamanan Dasar',
        description:
          'Menghubungkan layanan API dengan basis data relasional dan autentikasi token.',
        sessionDate: new Date('2026-08-07T08:00:00.000Z'),
        location: 'Laboratorium Komputer — Banjarbaru',
        status: TrainingSessionStatus.COMPLETED,
        materials: [
          {
            order: 1,
            type: TrainingMaterialType.TOPIC,
            title: 'Pemodelan Relasi & Query Terstruktur',
            description: 'Relasi one-to-many, many-to-many, serta indeks dasar.',
            instructorName: 'Herman Saputra',
            startTime: '09:00',
            endTime: '11:30'
          }
        ]
      }
    ]
  },
  {
    code: 'TRG-2026-02',
    slug: 'sistem-informasi-manajemen-basis-data-batch-1',
    categorySlug: 'teknologi-digital',
    vendorCode: 'VND-BJB-001',
    title: 'Sistem Informasi & Manajemen Basis Data — Batch 1',
    shortDescription:
      'Perancangan skema relasional, normalisasi data, query terstruktur, dan keamanan aplikasi web.',
    description:
      'Perancangan skema relasional, query terstruktur, dan keamanan aplikasi web untuk sistem informasi organisasi.',
    level: TrainingLevel.INTERMEDIATE,
    method: TrainingMethod.OFFLINE,
    targetAudience: 'Pengelola sistem informasi, analis data junior, dan staf teknis.',
    competencies: ['Pengelolaan Basis Data', 'Analisis Data', 'Keamanan Informasi'],
    tags: ['Teknologi', 'Menengah', 'Offline', 'Sertifikasi'],
    benefits: [
      'Mampu merancang skema basis data bebas anomali',
      'Memahami pencegahan SQL injection dan backup rutin'
    ],
    requirements: ['Menguasai dasar operasi tabel atau SQL dasar'],
    status: TrainingStatus.COMPLETED,
    startDate: new Date('2026-08-18T08:00:00.000Z'),
    endDate: new Date('2026-08-27T17:00:00.000Z'),
    registrationStart: new Date('2026-07-25T00:00:00.000Z'),
    registrationEnd: new Date('2026-08-15T23:59:59.000Z'),
    quota: 25,
    minParticipants: 8,
    coverUrl: '/images/trainings/cover-database.png',
    bannerUrl: null,
    bannerDescription: 'Kuasi pemodelan basis data relasional dan keamanan sistem informasi.',
    promotionDescription:
      'Pelatihan praktis penyusunan skema basis data, relasi kunci, dan praktik terbaik pengelolaan data.',
    isPublished: true,
    isFeatured: false,
    assessmentEnabled: true,
    passingScore: 75,
    gradeRanges: DEFAULT_GRADE_RANGES,
    certificateEnabled: true,
    certificateNote: 'Sertifikat diterbitkan setelah lulus evaluasi akhir dan proyek mini.',
    sessions: [
      {
        sessionNumber: 1,
        title: 'Sesi 1 — Normalisasi & Relasi Entitas',
        description: 'Menyusun ERD dan menerapkannya ke tabel relasional.',
        sessionDate: new Date('2026-08-18T08:00:00.000Z'),
        location: 'Ruang Pelatihan Vokasi Lt. 2',
        status: TrainingSessionStatus.COMPLETED,
        materials: [
          {
            order: 1,
            type: TrainingMaterialType.TOPIC,
            title: 'Normalisasi 1NF–3NF & Foreign Key',
            description: 'Menghindari duplikasi data dan menjaga integritas relasi.',
            instructorName: 'Herman Saputra',
            startTime: '08:30',
            endTime: '11:00'
          }
        ]
      }
    ]
  },
  {
    code: 'TRG-2026-03',
    slug: 'kewirausahaan-model-bisnis-umkm-batch-1',
    categorySlug: 'kewirausahaan',
    vendorCode: 'VND-BJM-002',
    title: 'Kewirausahaan & Model Bisnis UMKM — Batch 1',
    shortDescription:
      'Penyusunan business model canvas, validasi pasar, dan strategi pengembangan usaha UMKM.',
    description:
      'Penyusunan business model canvas, validasi pasar, dan strategi pengembangan usaha berkelanjutan.',
    level: TrainingLevel.BEGINNER,
    method: TrainingMethod.OFFLINE,
    targetAudience: 'Pelaku UMKM, calon wirausaha, dan pengelola usaha mikro.',
    competencies: ['Manajemen Keuangan', 'Komunikasi Efektif', 'Pemecahan Masalah'],
    tags: ['Pemula', 'Offline', 'Gratis', 'Sertifikasi'],
    benefits: [
      'Memiliki draf Business Model Canvas untuk usaha sendiri',
      'Memahami cara menguji minat pasar sebelum ekspansi'
    ],
    requirements: ['Memiliki ide usaha atau usaha yang sedang berjalan'],
    status: TrainingStatus.ONGOING,
    startDate: new Date('2026-10-15T08:00:00.000Z'),
    endDate: new Date('2026-11-30T17:00:00.000Z'),
    registrationStart: new Date('2026-09-20T00:00:00.000Z'),
    registrationEnd: new Date('2026-10-12T23:59:59.000Z'),
    quota: 40,
    minParticipants: 12,
    coverUrl: '/images/trainings/cover-umkm.png',
    bannerUrl: '/images/trainings/banner-umkm.png',
    bannerDescription: 'Susun model bisnis UMKM yang terukur dan siap tumbuh.',
    promotionDescription:
      'Bimbingan penyusunan model bisnis, segmentasi pelanggan, dan struktur biaya bagi pelaku UMKM.',
    isPublished: true,
    isFeatured: true,
    assessmentEnabled: true,
    passingScore: 70,
    gradeRanges: DEFAULT_GRADE_RANGES,
    certificateEnabled: true,
    certificateNote:
      'Diberikan setelah peserta mempresentasikan rancangan model bisnis.',
    sessions: [
      {
        sessionNumber: 1,
        title: 'Sesi 1 — Business Model Canvas & Value Proposition',
        description: 'Memetakan 9 blok BMC dan nilai pembeda produk usaha.',
        sessionDate: new Date('2026-10-15T08:00:00.000Z'),
        location: 'Aula Inkubasi Bisnis Banjarbaru',
        status: TrainingSessionStatus.ONGOING,
        materials: [
          {
            order: 1,
            type: TrainingMaterialType.TOPIC,
            title: 'Identifikasi Segmen Pelanggan & Proposisi Nilai',
            description: 'Menentukan masalah pelanggan dan solusi produk.',
            instructorName: 'Siti Rahma',
            startTime: '09:00',
            endTime: '11:30'
          }
        ]
      }
    ]
  },
  {
    code: 'TRG-2026-04',
    slug: 'digital-marketing-seo-konten-kreator-batch-1',
    categorySlug: 'pemasaran',
    vendorCode: 'VND-BJB-003',
    title: 'Digital Marketing, SEO & Konten Kreator — Batch 1',
    shortDescription:
      'Strategi pemasaran digital, optimasi SEO, dan produksi konten media sosial untuk usaha.',
    description:
      'Strategi pemasaran digital, optimasi SEO, dan produksi konten media sosial secara konsisten.',
    level: TrainingLevel.BEGINNER,
    method: TrainingMethod.HYBRID,
    targetAudience: 'Pelaku usaha, tim pemasaran, dan kreator konten pemula.',
    competencies: ['Komunikasi Efektif', 'Analisis Data', 'Pemecahan Masalah'],
    tags: ['Digital', 'Pemula', 'Hybrid'],
    benefits: [
      'Menyusun kalender konten bulanan dan riset kata kunci dasar',
      'Memahami metrik performa konten dan kampanye digital'
    ],
    requirements: ['Memiliki akun media sosial atau katalog produk/layanan'],
    status: TrainingStatus.ONGOING,
    startDate: new Date('2026-10-20T08:00:00.000Z'),
    endDate: new Date('2026-12-05T17:00:00.000Z'),
    registrationStart: new Date('2026-09-25T00:00:00.000Z'),
    registrationEnd: new Date('2026-10-18T23:59:59.000Z'),
    quota: 35,
    minParticipants: 10,
    coverUrl: null,
    bannerUrl: null,
    bannerDescription: 'Optimalkan jangkauan digital lewat strategi konten & SEO.',
    promotionDescription:
      'Pelajari cara menyusun konten menarik, riset kata kunci, dan membaca performa kanal digital.',
    isPublished: true,
    isFeatured: false,
    assessmentEnabled: false,
    passingScore: 70,
    gradeRanges: DEFAULT_GRADE_RANGES,
    certificateEnabled: true,
    certificateNote: 'Diberikan kepada peserta yang menyelesaikan seluruh sesi praktik.',
    sessions: [
      {
        sessionNumber: 1,
        title: 'Sesi 1 — Riset Audiens & Strategi Konten',
        description: 'Merancang pilar konten sesuai karakter audiens.',
        sessionDate: new Date('2026-10-20T08:00:00.000Z'),
        location: 'Studio Kreatif Banjarbaru',
        status: TrainingSessionStatus.ONGOING,
        materials: [
          {
            order: 1,
            type: TrainingMaterialType.TOPIC,
            title: 'Penyusunan Content Pillar & Hook',
            description: 'Teknik menulis pembuka konten dan ajakan bertindak.',
            instructorName: 'Rina Kartika',
            startTime: '09:00',
            endTime: '11:00'
          }
        ]
      }
    ]
  },
  {
    code: 'TRG-2026-05',
    slug: 'administrasi-perkantoran-pembukuan-batch-1',
    categorySlug: 'administrasi-perkantoran',
    vendorCode: null,
    title: 'Administrasi Perkantoran & Pembukuan — Batch 1',
    shortDescription:
      'Tata kelola dokumen administrasi, pencatatan kas harian, dan pelaporan usaha tertib.',
    description:
      'Tata kelola dokumen administrasi, pencatatan kas, dan pelaporan usaha untuk ketertiban operasional.',
    level: TrainingLevel.BEGINNER,
    method: TrainingMethod.OFFLINE,
    targetAudience: 'Staf administrasi, tenaga tata usaha, dan pelaku usaha kecil.',
    competencies: ['Administrasi Perkantoran', 'Penyusunan Laporan', 'Microsoft Excel'],
    tags: ['Pemula', 'Offline', 'Produktivitas'],
    benefits: [
      'Menata arsip dan pencatatan arus kas secara rapi',
      'Menyusun rekap laporan bulanan dengan lembar kerja'
    ],
    requirements: ['Dapat mengoperasikan komputer dasar'],
    status: TrainingStatus.COMPLETED,
    startDate: new Date('2026-09-01T08:00:00.000Z'),
    endDate: new Date('2026-09-12T17:00:00.000Z'),
    registrationStart: new Date('2026-08-10T00:00:00.000Z'),
    registrationEnd: new Date('2026-08-29T23:59:59.000Z'),
    quota: 25,
    minParticipants: 8,
    coverUrl: null,
    bannerUrl: null,
    bannerDescription: 'Tertibkan administrasi dan pembukuan harian secara praktis.',
    promotionDescription:
      'Latihan pengelolaan dokumen, format pencatatan kas, dan pelaporan rutin yang mudah diikuti.',
    isPublished: true,
    isFeatured: false,
    assessmentEnabled: true,
    passingScore: 75,
    gradeRanges: DEFAULT_GRADE_RANGES,
    certificateEnabled: true,
    certificateNote:
      'Sertifikat diterbitkan bagi peserta yang memenuhi standar kelulusan.',
    sessions: [
      {
        sessionNumber: 1,
        title: 'Sesi 1 — Pengarsipan & Pencatatan Kas',
        description: 'Struktur pengarsipan dokumen dan buku kas masuk/keluar.',
        sessionDate: new Date('2026-09-01T08:00:00.000Z'),
        location: 'Ruang Kelas Administrasi',
        status: TrainingSessionStatus.COMPLETED,
        materials: [
          {
            order: 1,
            type: TrainingMaterialType.TOPIC,
            title: 'Format Buku Kas & Rekonsiliasi Sederhana',
            description: 'Mencatat transaksi harian dan mengecek selisih saldo.',
            instructorName: 'Nadia Putri',
            startTime: '08:30',
            endTime: '11:00'
          }
        ]
      }
    ]
  },
  {
    code: 'TRG-2026-06',
    slug: 'keselamatan-kesehatan-kerja-k3-industri-batch-1',
    categorySlug: 'industri-manufaktur',
    vendorCode: 'VND-TNH-004',
    title: 'Keselamatan & Kesehatan Kerja (K3) Industri — Batch 1',
    shortDescription:
      'Identifikasi bahaya kerja, prosedur keselamatan operasional, dan efisiensi proses produksi.',
    description:
      'Identifikasi bahaya kerja, prosedur keselamatan, dan efisiensi proses produksi di lingkungan kerja.',
    level: TrainingLevel.INTERMEDIATE,
    method: TrainingMethod.OFFLINE,
    targetAudience: 'Supervisor lapangan, operator produksi, dan penanggung jawab K3.',
    competencies: ['Pemecahan Masalah', 'Penyusunan Laporan', 'Manajemen Waktu'],
    tags: ['Menengah', 'Offline', 'Sertifikasi'],
    benefits: [
      'Mampu melakukan identifikasi bahaya dan pengendalian risiko dasar',
      'Memahami prosedur tanggap darurat dan pelaporan insiden'
    ],
    requirements: ['Terlibat dalam aktivitas operasional atau produksi'],
    status: TrainingStatus.ONGOING,
    startDate: new Date('2026-11-01T08:00:00.000Z'),
    endDate: new Date('2026-11-29T17:00:00.000Z'),
    registrationStart: new Date('2026-10-01T00:00:00.000Z'),
    registrationEnd: new Date('2026-10-28T23:59:59.000Z'),
    quota: 30,
    minParticipants: 10,
    coverUrl: null,
    bannerUrl: null,
    bannerDescription: 'Terapkan standar keselamatan kerja dan efisiensi operasional.',
    promotionDescription:
      'Pembekalan identifikasi risiko kerja, penggunaan APD, dan prosedur keselamatan operasional.',
    isPublished: true,
    isFeatured: false,
    assessmentEnabled: true,
    passingScore: 75,
    gradeRanges: DEFAULT_GRADE_RANGES,
    certificateEnabled: true,
    certificateNote: 'Diberikan setelah lulus ujian tertulis dan simulasi lapangan.',
    sessions: [
      {
        sessionNumber: 1,
        title: 'Sesi 1 — Identifikasi Bahaya & Pengendalian Risiko',
        description: 'Mengenali potensi bahaya fisik, kimia, dan ergonomis di area kerja.',
        sessionDate: new Date('2026-11-01T08:00:00.000Z'),
        location: 'Aula Balai Pelatihan',
        status: TrainingSessionStatus.ONGOING,
        materials: [
          {
            order: 1,
            type: TrainingMaterialType.TOPIC,
            title: 'Hirarki Pengendalian Risiko Kerja',
            description: 'Eliminasi, substitusi, rekayasa, administrasi, dan APD.',
            instructorName: 'Dr. Andi Wijaya',
            startTime: '08:30',
            endTime: '11:00'
          }
        ]
      }
    ]
  },
  {
    code: 'TRG-2026-07',
    slug: 'laporan-keuangan-arus-kas-umkm-batch-1',
    categorySlug: 'keuangan',
    vendorCode: 'VND-BJM-002',
    title: 'Laporan Keuangan & Arus Kas UMKM — Batch 1',
    shortDescription:
      'Pemisahan keuangan usaha, pencatatan arus kas, dan penyusunan laporan laba rugi sederhana.',
    description:
      'Pemisahan keuangan usaha, pencatatan arus kas, dan laporan laba rugi sederhana untuk UMKM.',
    level: TrainingLevel.BEGINNER,
    method: TrainingMethod.ONLINE,
    targetAudience: 'Pelaku UMKM yang ingin menata arus kas dan laporan keuangan usaha.',
    competencies: ['Manajemen Keuangan', 'Penyusunan Laporan'],
    tags: ['Online', 'Pemula', 'Gratis'],
    benefits: [
      'Memisahkan rekening/pencatatan pribadi dan usaha',
      'Menyusun laporan arus kas dan laba rugi bulanan'
    ],
    requirements: ['Memiliki catatan transaksi usaha atau rencana memulai usaha'],
    status: TrainingStatus.OPEN,
    startDate: new Date('2026-11-18T08:00:00.000Z'),
    endDate: new Date('2026-12-12T17:00:00.000Z'),
    registrationStart: new Date('2026-10-25T00:00:00.000Z'),
    registrationEnd: new Date('2026-11-15T23:59:59.000Z'),
    quota: 50,
    minParticipants: 15,
    coverUrl: null,
    bannerUrl: null,
    bannerDescription: 'Kelola arus kas dan laporan keuangan usaha lebih jelas.',
    promotionDescription:
      'Sesi daring interaktif tentang pemisahan dana usaha, arus kas, dan evaluasi profitabilitas.',
    isPublished: true,
    isFeatured: false,
    assessmentEnabled: true,
    passingScore: 70,
    gradeRanges: DEFAULT_GRADE_RANGES,
    certificateEnabled: false,
    certificateNote: '',
    sessions: [
      {
        sessionNumber: 1,
        title: 'Sesi 1 — Pemisahan Keuangan & Arus Kas',
        description: 'Dasar pencatatan kas masuk, kas keluar, dan pemisahan dana.',
        sessionDate: new Date('2026-11-18T08:00:00.000Z'),
        location: 'Ruang Daring / Zoom Meeting',
        status: TrainingSessionStatus.SCHEDULED,
        materials: [
          {
            order: 1,
            type: TrainingMaterialType.TOPIC,
            title: 'Menyusun Laporan Arus Kas Bulanan',
            description: 'Praktik menyusun ringkasan kas dari transaksi harian.',
            instructorName: 'Siti Rahma',
            startTime: '13:00',
            endTime: '15:00'
          }
        ]
      }
    ]
  }
]

const TOPIC_TEMPLATES: {
  title: string
  categorySlug: string
  vendorCode: string | null
  level: TrainingLevel
  method: TrainingMethod
  competencies: string[]
  tags: string[]
}[] = [
  {
    title: 'Pengembangan Aplikasi Web & REST API',
    categorySlug: 'teknologi-digital',
    vendorCode: 'VND-BJB-001',
    level: TrainingLevel.INTERMEDIATE,
    method: TrainingMethod.HYBRID,
    competencies: ['Pemrograman Web', 'Pengelolaan Basis Data'],
    tags: ['Teknologi', 'Hybrid', 'Sertifikasi']
  },
  {
    title: 'Kewirausahaan & Model Bisnis UMKM',
    categorySlug: 'kewirausahaan',
    vendorCode: 'VND-BJM-002',
    level: TrainingLevel.BEGINNER,
    method: TrainingMethod.OFFLINE,
    competencies: ['Manajemen Keuangan', 'Komunikasi Efektif'],
    tags: ['Pemula', 'Offline', 'Gratis']
  },
  {
    title: 'Digital Marketing & Manajemen Konten',
    categorySlug: 'pemasaran',
    vendorCode: 'VND-BJB-003',
    level: TrainingLevel.BEGINNER,
    method: TrainingMethod.ONLINE,
    competencies: ['Komunikasi Efektif', 'Analisis Data'],
    tags: ['Digital', 'Online']
  },
  {
    title: 'Administrasi & Pembukuan Usaha',
    categorySlug: 'administrasi-perkantoran',
    vendorCode: null,
    level: TrainingLevel.BEGINNER,
    method: TrainingMethod.OFFLINE,
    competencies: ['Administrasi Perkantoran', 'Penyusunan Laporan'],
    tags: ['Produktivitas', 'Offline']
  },
  {
    title: 'Keselamatan Kerja (K3) & Operasional',
    categorySlug: 'industri-manufaktur',
    vendorCode: 'VND-TNH-004',
    level: TrainingLevel.INTERMEDIATE,
    method: TrainingMethod.OFFLINE,
    competencies: ['Pemecahan Masalah', 'Manajemen Waktu'],
    tags: ['Menengah', 'Sertifikasi']
  }
]

const STATUS_LIST: TrainingStatus[] = [
  TrainingStatus.COMPLETED,
  TrainingStatus.ONGOING,
  TrainingStatus.OPEN,
  TrainingStatus.DRAFT
]

export async function seedTrainings(
  prisma: PrismaClient,
  adminUserId?: string,
  extraCount = 13,
  syncSessions = true
) {
  const actorId = adminUserId ?? null
  const actor = actorId
    ? await prisma.user.findUnique({ where: { id: actorId }, select: { fullName: true } })
    : null
  const actorName = actor?.fullName ?? 'System Seeder'

  const [categories, vendors] = await Promise.all([
    prisma.trainingCategory.findMany({
      where: { deletedAt: null },
      select: { id: true, slug: true }
    }),
    prisma.vendor.findMany({
      select: { id: true, vendorCode: true }
    })
  ])

  const categoryIdBySlug = new Map(categories.map((c) => [c.slug, c.id]))
  const vendorIdByCode = new Map(vendors.map((v) => [v.vendorCode, v.id]))
  const fallbackCategoryId = categories[0]?.id ?? null

  const items: TrainingSeedItem[] = [...BASE_TRAININGS]

  for (let i = 1; i <= extraCount; i++) {
    const num = BASE_TRAININGS.length + i
    const code = `TRG-2026-${String(num).padStart(2, '0')}`
    const tpl = TOPIC_TEMPLATES[(i - 1) % TOPIC_TEMPLATES.length]
    const batchNum = Math.ceil(num / 5)
    const title = `${tpl.title} — Batch ${batchNum}`
    const slug = `${toSlug(title)}-${num}`

    const startDate = faker.date.between({
      from: '2026-07-01T00:00:00.000Z',
      to: '2026-11-25T00:00:00.000Z'
    })
    const endDate = new Date(
      startDate.getTime() + faker.number.int({ min: 3, max: 14 }) * 24 * 60 * 60 * 1000
    )
    const registrationStart = new Date(startDate.getTime() - 21 * 24 * 60 * 60 * 1000)
    const registrationEnd = new Date(startDate.getTime() - 2 * 24 * 60 * 60 * 1000)

    const sessionDate = new Date(startDate.getTime() + 12 * 60 * 60 * 1000)
    const status = STATUS_LIST[(i - 1) % STATUS_LIST.length]

    items.push({
      code,
      slug,
      categorySlug: tpl.categorySlug,
      vendorCode: tpl.vendorCode,
      title,
      shortDescription: `Program ${tpl.title.toLowerCase()} untuk peningkatan kompetensi peserta.`,
      description: faker.lorem.sentence(),
      level: tpl.level,
      method: tpl.method,
      targetAudience: 'Peserta umum dan pelaku usaha/tenaga kerja sesuai bidang program.',
      competencies: tpl.competencies,
      tags: tpl.tags,
      benefits: [
        'Memahami konsep inti dan praktik lapangan',
        'Mendapatkan materi serta pendampingan sesi'
      ],
      requirements: ['Bersedia mengikuti rangkaian sesi sesuai jadwal'],
      status,
      startDate,
      endDate,
      registrationStart,
      registrationEnd,
      quota: faker.number.int({ min: 20, max: 50 }),
      minParticipants: 5,
      coverUrl: null,
      bannerUrl: null,
      bannerDescription: `Program ${tpl.title} — Batch ${batchNum}.`,
      promotionDescription: faker.lorem.paragraph(),
      isPublished: status !== TrainingStatus.DRAFT,
      isFeatured: i <= 2,
      assessmentEnabled: true,
      passingScore: 75,
      gradeRanges: DEFAULT_GRADE_RANGES,
      certificateEnabled: true,
      certificateNote: 'Diterbitkan setelah memenuhi ketentuan kehadiran dan penilaian.',
      sessions: [
        {
          sessionNumber: 1,
          title: `Sesi 1 — Pengantar ${tpl.title}`,
          description: faker.lorem.sentence(),
          sessionDate,
          location: 'Ruang Pelatihan Utama',
          status: mapTrainingToSessionStatus(status),
          materials: [
            {
              order: 1,
              type: TrainingMaterialType.TOPIC,
              title: `Materi 1 — Dasar ${tpl.competencies[0] ?? 'Kompetensi'}`,
              description: faker.lorem.sentence(),
              instructorName: 'Instruktur Utama',
              startTime: '09:00',
              endTime: '11:00'
            }
          ]
        }
      ]
    })
  }

  for (const item of items) {
    const categoryId = categoryIdBySlug.get(item.categorySlug) ?? fallbackCategoryId
    const vendorId = item.vendorCode ? (vendorIdByCode.get(item.vendorCode) ?? null) : null

    const existing = await prisma.training.findUnique({
      where: { code: item.code },
      select: { id: true }
    })

    const training = await prisma.training.upsert({
      where: { code: item.code },
      update: {
        slug: item.slug,
        categoryId,
        vendorId,
        title: item.title,
        shortDescription: item.shortDescription,
        description: item.description,
        level: item.level,
        method: item.method,
        targetAudience: item.targetAudience,
        competencies: item.competencies,
        tags: item.tags,
        benefits: item.benefits,
        requirements: item.requirements,
        status: item.status,
        startDate: item.startDate,
        endDate: item.endDate,
        registrationStart: item.registrationStart,
        registrationEnd: item.registrationEnd,
        quota: item.quota,
        minParticipants: item.minParticipants,
        coverUrl: item.coverUrl,
        bannerUrl: item.bannerUrl,
        bannerDescription: item.bannerDescription,
        promotionDescription: item.promotionDescription,
        isPublished: item.isPublished,
        isFeatured: item.isFeatured,
        assessmentEnabled: item.assessmentEnabled,
        passingScore: item.passingScore,
        gradeRanges: item.gradeRanges,
        certificateEnabled: item.certificateEnabled,
        certificateNote: item.certificateNote,
        updatedById: actorId,
        deletedAt: null
      },
      create: {
        code: item.code,
        slug: item.slug,
        categoryId,
        vendorId,
        title: item.title,
        shortDescription: item.shortDescription,
        description: item.description,
        level: item.level,
        method: item.method,
        targetAudience: item.targetAudience,
        competencies: item.competencies,
        tags: item.tags,
        benefits: item.benefits,
        requirements: item.requirements,
        status: item.status,
        startDate: item.startDate,
        endDate: item.endDate,
        registrationStart: item.registrationStart,
        registrationEnd: item.registrationEnd,
        quota: item.quota,
        minParticipants: item.minParticipants,
        coverUrl: item.coverUrl,
        bannerUrl: item.bannerUrl,
        bannerDescription: item.bannerDescription,
        promotionDescription: item.promotionDescription,
        isPublished: item.isPublished,
        isFeatured: item.isFeatured,
        assessmentEnabled: item.assessmentEnabled,
        passingScore: item.passingScore,
        gradeRanges: item.gradeRanges,
        certificateEnabled: item.certificateEnabled,
        certificateNote: item.certificateNote,
        createdById: actorId,
        updatedById: actorId
      },
      select: { id: true }
    })

    await prisma.trainingHistory.create({
      data: {
        trainingId: training.id,
        action: existing ? TrainingHistoryAction.UPDATED : TrainingHistoryAction.CREATED,
        newValue: {
          code: item.code,
          title: item.title,
          status: item.status
        },
        description: existing
          ? `Memperbarui data pelatihan ${item.code} (${item.title})`
          : `Membuat data pelatihan ${item.code} (${item.title})`,
        changedById: actorId,
        changedByName: actorName
      }
    })

    if (syncSessions) {
      for (const s of item.sessions) {
        const existingSession = await prisma.trainingSession.findFirst({
          where: {
            trainingId: training.id,
            sessionNumber: s.sessionNumber
          },
          select: { id: true }
        })

        const sessionRecord = existingSession
          ? await prisma.trainingSession.update({
            where: { id: existingSession.id },
            data: {
              title: s.title,
              description: s.description ?? null,
              sessionDate: s.sessionDate,
              location: s.location ?? null,
              status: s.status
            },
            select: { id: true }
          })
          : await prisma.trainingSession.create({
            data: {
              trainingId: training.id,
              sessionNumber: s.sessionNumber,
              title: s.title,
              description: s.description ?? null,
              sessionDate: s.sessionDate,
              location: s.location ?? null,
              status: s.status
            },
            select: { id: true }
          })

        await prisma.trainingMaterial.deleteMany({
          where: { sessionId: sessionRecord.id }
        })

        if (s.materials.length > 0) {
          await prisma.trainingMaterial.createMany({
            data: s.materials.map((m) => ({
              sessionId: sessionRecord.id,
              order: m.order,
              type: m.type,
              title: m.title,
              description: m.description ?? null,
              instructorName: m.instructorName,
              startTime: m.startTime,
              endTime: m.endTime,
              durationMinutes: getDurationMinutes(m.startTime, m.endTime)
            }))
          })
        }
      }
    }
  }

  console.log(`✅ Seeded ${items.length} trainings`)
}
