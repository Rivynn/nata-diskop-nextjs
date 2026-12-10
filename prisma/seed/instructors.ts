import {
  EngagementStatus,
  EngagementType,
  EvaluatorSource,
  TrainerDocumentStatus,
  TrainerDocumentType,
  UserStatus,
  type PrismaClient
} from '@/generated/prisma/client'

type InstructorRatingSeed = {
  reviewerEmail: string
  evaluatorSource: EvaluatorSource
  trainingId: string
  rating: number
  title: string
  comment: string
  isVisible: boolean
}

type InstructorSeedItem = {
  trainerCode: string
  email: string
  username: string
  fullName: string
  avatarUrl: string
  education: string
  institution: string
  major: string
  graduationYear: number
  position: string
  experienceYears: number
  specialization: string
  description: string
  bio: string
  isVerified: boolean
  engagementType: EngagementType
  vendorCode?: string | null
  orgName?: string | null
  engagementStatus: EngagementStatus
  expertises: { title: string; isPrimary: boolean }[]
  ratings: InstructorRatingSeed[]
}

const INSTRUCTOR_SEEDS: InstructorSeedItem[] = [
  {
    trainerCode: 'TRN-001',
    email: 'ahmad.fauzan@pelatih.test',
    username: 'ahmad.fauzan',
    fullName: 'Ahmad Fauzan',
    avatarUrl: '/images/avatars/1.png',
    education: 'S2',
    institution: 'Universitas Lambung Mangkurat',
    major: 'Ilmu Komputer',
    graduationYear: 2020,
    position: 'Pelatih Teknologi & Digital',
    experienceYears: 7,
    specialization: 'Full-Stack Web & Arsitektur Sistem',
    description:
      'Pelatih dengan fokus pada pengembangan kompetensi digital, pemrograman, pengembangan aplikasi web, dan transformasi teknologi.',
    bio: 'Berpengalaman membimbing batch pelatihan web modern, REST API, dan manajemen basis data relasional.',
    isVerified: true,
    engagementType: EngagementType.CONTRACT,
    vendorCode: 'VND-BJB-001',
    orgName: 'Balai Pelatihan Vokasi Banjarbaru',
    engagementStatus: EngagementStatus.ACTIVE,
    expertises: [
      { title: 'Programming', isPrimary: true },
      { title: 'Laravel', isPrimary: false },
      { title: 'Web Development', isPrimary: false },
      { title: 'Database', isPrimary: false }
    ],
    ratings: [
      {
        reviewerEmail: 'peserta.andi@mail.test',
        evaluatorSource: EvaluatorSource.PARTICIPANT,
        trainingId: 'TRG-2026-01',
        rating: 5,
        title: 'Penyampaian sangat terstruktur',
        comment: 'Penjelasan sangat terstruktur, bertahap, dan mudah diikuti oleh peserta.',
        isVisible: true
      },
      {
        reviewerEmail: 'peserta.maya@mail.test',
        evaluatorSource: EvaluatorSource.PARTICIPANT,
        trainingId: 'TRG-2026-01',
        rating: 5,
        title: 'Studi kasus relevan dengan kerja',
        comment: 'Studi kasus aplikasinya relevan dengan kebutuhan pengembangan aplikasi di lapangan.',
        isVisible: true
      },
      {
        reviewerEmail: 'peserta.rafi@mail.test',
        evaluatorSource: EvaluatorSource.PARTICIPANT,
        trainingId: 'TRG-2026-02',
        rating: 5,
        title: 'Responsif saat debugging',
        comment: 'Sangat sabar dan cepat membantu ketika peserta menemui error atau bug saat praktik.',
        isVisible: true
      },
      {
        reviewerEmail: 'pegawai.rina@diskop.test',
        evaluatorSource: EvaluatorSource.STAFF,
        trainingId: 'TRG-2026-01',
        rating: 5,
        title: 'Disiplin dan koordinasi lancar',
        comment: 'Hadir tepat waktu, materi siap sebelum sesi dimulai, dan koordinasi kelas berjalan baik.',
        isVisible: true
      },
      {
        reviewerEmail: 'mitra.banua@vendor.test',
        evaluatorSource: EvaluatorSource.VENDOR,
        trainingId: 'TRG-2026-02',
        rating: 4,
        title: 'Kompetensi teknis sesuai standar',
        comment: 'Standar teknis dan alur kerja yang diajarkan selaras dengan kebutuhan tim industri.',
        isVisible: true
      }
    ]
  },
  {
    trainerCode: 'TRN-002',
    email: 'siti.rahma@pelatih.test',
    username: 'siti.rahma',
    fullName: 'Siti Rahma',
    avatarUrl: '/images/avatars/2.png',
    education: 'S2',
    institution: 'Universitas Islam Kalimantan',
    major: 'Manajemen Bisnis',
    graduationYear: 2019,
    position: 'Pelatih Kewirausahaan',
    experienceYears: 8,
    specialization: 'Model Bisnis & Skalabilitas UMKM',
    description:
      'Berfokus pada pengembangan kewirausahaan, pengelolaan usaha, strategi bisnis, dan pengembangan kapasitas pelaku UMKM.',
    bio: 'Mentor pendampingan UMKM lokal untuk penyusunan business model canvas dan strategi pasar.',
    isVerified: true,
    engagementType: EngagementType.PERMANENT,
    vendorCode: 'VND-BJM-002',
    orgName: 'Pusat Inkubasi Bisnis Kalimantan',
    engagementStatus: EngagementStatus.ACTIVE,
    expertises: [
      { title: 'Kewirausahaan', isPrimary: true },
      { title: 'UMKM', isPrimary: false },
      { title: 'Keuangan & Pembukuan', isPrimary: false }
    ],
    ratings: [
      {
        reviewerEmail: 'peserta.maya@mail.test',
        evaluatorSource: EvaluatorSource.PARTICIPANT,
        trainingId: 'TRG-2026-03',
        rating: 5,
        title: 'Insight praktis untuk usaha',
        comment: 'Banyak insight praktis untuk menyusun model bisnis dan memetakan target pasar UMKM.',
        isVisible: true
      },
      {
        reviewerEmail: 'peserta.salsa@mail.test',
        evaluatorSource: EvaluatorSource.PARTICIPANT,
        trainingId: 'TRG-2026-03',
        rating: 5,
        title: 'Sesi diskusi hidup dan memotivasi',
        comment: 'Materinya aplikatif, diskusi interaktif, dan sangat memotivasi pelaku usaha baru.',
        isVisible: true
      },
      {
        reviewerEmail: 'pegawai.budi@diskop.test',
        evaluatorSource: EvaluatorSource.STAFF,
        trainingId: 'TRG-2026-03',
        rating: 5,
        title: 'Pendampingan peserta sangat baik',
        comment: 'Mampu mengarahkan peserta dengan latar belakang usaha yang beragam secara merata.',
        isVisible: true
      },
      {
        reviewerEmail: 'mitra.karya@vendor.test',
        evaluatorSource: EvaluatorSource.VENDOR,
        trainingId: 'TRG-2026-07',
        rating: 4,
        title: 'Pendekatan bisnis terukur',
        comment: 'Kerangka evaluasi usaha dan perencanaan pengembangan produk cukup matang.',
        isVisible: false
      }
    ]
  },
  {
    trainerCode: 'TRN-003',
    email: 'budi.santoso@pelatih.test',
    username: 'budi.santoso',
    fullName: 'Budi Santoso',
    avatarUrl: '/images/avatars/3.png',
    education: 'S1',
    institution: 'Politeknik Negeri Banjarmasin',
    major: 'Bisnis Digital',
    graduationYear: 2018,
    position: 'Pelatih Digital Marketing',
    experienceYears: 6,
    specialization: 'Performance Marketing & SEO',
    description:
      'Pelatih bidang pemasaran digital dengan pengalaman pada strategi branding, media sosial, pemasaran konten, dan pengembangan bisnis.',
    bio: 'Membantu brand lokal meningkatkan jangkauan konten organik dan kampanye digital.',
    isVerified: true,
    engagementType: EngagementType.CONTRACT,
    vendorCode: 'VND-BJB-003',
    orgName: 'Akademi Industri Kreatif Borneo',
    engagementStatus: EngagementStatus.ACTIVE,
    expertises: [
      { title: 'Digital Marketing', isPrimary: true },
      { title: 'SEO', isPrimary: false },
      { title: 'Kewirausahaan', isPrimary: false }
    ],
    ratings: [
      {
        reviewerEmail: 'peserta.andi@mail.test',
        evaluatorSource: EvaluatorSource.PARTICIPANT,
        trainingId: 'TRG-2026-04',
        rating: 5,
        title: 'Audit SEO dan riset kata kunci jelas',
        comment: 'Audit SEO dan strategi kontennya sangat tajam dan langsung bisa dipraktikkan.',
        isVisible: true
      },
      {
        reviewerEmail: 'peserta.rafi@mail.test',
        evaluatorSource: EvaluatorSource.PARTICIPANT,
        trainingId: 'TRG-2026-04',
        rating: 4,
        title: 'Praktik kampanye cukup membantu',
        comment: 'Praktik langsung membuat materi iklan membantu, meski durasi evaluasi kampanye bisa ditambah.',
        isVisible: true
      },
      {
        reviewerEmail: 'mitra.banua@vendor.test',
        evaluatorSource: EvaluatorSource.VENDOR,
        trainingId: 'TRG-2026-04',
        rating: 5,
        title: 'Relevan dengan kebutuhan promosi digital',
        comment: 'Pendekatan pemasaran digital yang diajarkan sesuai dengan tren kanal promosi saat ini.',
        isVisible: true
      }
    ]
  },
  {
    trainerCode: 'TRN-004',
    email: 'dewi.lestari@pelatih.test',
    username: 'dewi.lestari',
    fullName: 'Dewi Lestari',
    avatarUrl: '/images/avatars/4.png',
    education: 'S1',
    institution: 'Universitas Lambung Mangkurat',
    major: 'Administrasi Niaga',
    graduationYear: 2017,
    position: 'Pelatih Administrasi & Keuangan',
    experienceYears: 9,
    specialization: 'Tata Kelola Administrasi & Pembukuan',
    description:
      'Pelatih administrasi dan perkantoran yang berfokus pada pengelolaan dokumen, tata kelola administrasi, dan produktivitas kerja.',
    bio: 'Berpengalaman melatih staf administrasi dan pelaku usaha dalam pencatatan keuangan tertib.',
    isVerified: true,
    engagementType: EngagementType.PERMANENT,
    vendorCode: null,
    orgName: 'Balai Pelatihan Vokasi Banjarbaru',
    engagementStatus: EngagementStatus.ACTIVE,
    expertises: [
      { title: 'Keuangan & Pembukuan', isPrimary: true },
      { title: 'UMKM', isPrimary: false }
    ],
    ratings: [
      {
        reviewerEmail: 'peserta.salsa@mail.test',
        evaluatorSource: EvaluatorSource.PARTICIPANT,
        trainingId: 'TRG-2026-05',
        rating: 5,
        title: 'Template pembukuan rapi dan mudah',
        comment: 'Template pembukuan yang diberikan sangat rapi dan mudah diterapkan untuk usaha harian.',
        isVisible: true
      },
      {
        reviewerEmail: 'peserta.maya@mail.test',
        evaluatorSource: EvaluatorSource.PARTICIPANT,
        trainingId: 'TRG-2026-05',
        rating: 4,
        title: 'Cocok untuk pemula administrasi',
        comment: 'Mudah dipahami bahkan untuk peserta yang baru mulai menata arsip dan pencatatan kas.',
        isVisible: true
      },
      {
        reviewerEmail: 'pegawai.rina@diskop.test',
        evaluatorSource: EvaluatorSource.STAFF,
        trainingId: 'TRG-2026-05',
        rating: 5,
        title: 'Ketertiban administrasi sangat baik',
        comment: 'Kelengkapan bahan ajar dan laporan kegiatan pelatihan tertib serta tepat waktu.',
        isVisible: true
      }
    ]
  },
  {
    trainerCode: 'TRN-005',
    email: 'rizky.pratama@pelatih.test',
    username: 'rizky.pratama',
    fullName: 'Rizky Pratama',
    avatarUrl: '/images/avatars/5.png',
    education: 'S1',
    institution: 'Institut Teknologi Sepuluh Nopember',
    major: 'Teknik Industri',
    graduationYear: 2019,
    position: 'Pelatih Industri & Manufaktur',
    experienceYears: 6,
    specialization: 'Keselamatan Kerja (K3) & Efisiensi Produksi',
    description:
      'Pelatih bidang industri dan manufaktur dengan fokus pada keselamatan kerja, proses produksi, dan peningkatan kompetensi teknis.',
    bio: 'Praktisi keselamatan kerja dan perbaikan alur kerja operasional industri.',
    isVerified: true,
    engagementType: EngagementType.CONTRACT,
    vendorCode: 'VND-TNH-004',
    orgName: 'Balai Pelatihan Vokasi Banjarbaru',
    engagementStatus: EngagementStatus.ACTIVE,
    expertises: [
      { title: 'Manufaktur & K3', isPrimary: true },
      { title: 'Programming', isPrimary: false }
    ],
    ratings: [
      {
        reviewerEmail: 'peserta.rafi@mail.test',
        evaluatorSource: EvaluatorSource.PARTICIPANT,
        trainingId: 'TRG-2026-06',
        rating: 5,
        title: 'Simulasi risiko kerja realistis',
        comment: 'Simulasi identifikasi risiko kerja sangat jelas dan realistis untuk kondisi kerja.',
        isVisible: true
      },
      {
        reviewerEmail: 'peserta.andi@mail.test',
        evaluatorSource: EvaluatorSource.PARTICIPANT,
        trainingId: 'TRG-2026-06',
        rating: 4,
        title: 'Contoh lapangan sangat membantu',
        comment: 'Materi K3 disampaikan dengan contoh kasus lapangan yang mudah diingat.',
        isVisible: true
      },
      {
        reviewerEmail: 'mitra.karya@vendor.test',
        evaluatorSource: EvaluatorSource.VENDOR,
        trainingId: 'TRG-2026-06',
        rating: 5,
        title: 'Sejalan dengan prosedur keselamatan',
        comment: 'Pemahaman prosedur keselamatan dan efisiensi proses sesuai kebutuhan operasional.',
        isVisible: true
      }
    ]
  },
  {
    trainerCode: 'TRN-006',
    email: 'nadia.putri@pelatih.test',
    username: 'nadia.putri',
    fullName: 'Nadia Putri',
    avatarUrl: '/images/avatars/6.png',
    education: 'S1',
    institution: 'Universitas Muhammadiyah Banjarmasin',
    major: 'Akuntansi',
    graduationYear: 2021,
    position: 'Pelatih Keuangan & Akuntansi Usaha',
    experienceYears: 5,
    specialization: 'Laporan Keuangan & Arus Kas UMKM',
    description:
      'Pelatih pengelolaan keuangan dan pembukuan dengan fokus pada literasi keuangan dan pengelolaan keuangan usaha.',
    bio: 'Membantu UMKM memisahkan keuangan pribadi dan usaha serta menyusun laporan bulanan.',
    isVerified: true,
    engagementType: EngagementType.CONTRACT,
    vendorCode: 'VND-BJM-002',
    orgName: 'Pusat Inkubasi Bisnis Kalimantan',
    engagementStatus: EngagementStatus.ACTIVE,
    expertises: [
      { title: 'Keuangan & Pembukuan', isPrimary: true },
      { title: 'Kewirausahaan', isPrimary: false }
    ],
    ratings: [
      {
        reviewerEmail: 'peserta.salsa@mail.test',
        evaluatorSource: EvaluatorSource.PARTICIPANT,
        trainingId: 'TRG-2026-07',
        rating: 5,
        title: 'Laporan laba rugi mudah dipahami',
        comment: 'Sangat membantu memahami penyusunan laporan laba rugi dan arus kas sederhana.',
        isVisible: true
      },
      {
        reviewerEmail: 'pegawai.budi@diskop.test',
        evaluatorSource: EvaluatorSource.STAFF,
        trainingId: 'TRG-2026-07',
        rating: 5,
        title: 'Materi terukur dan sistematis',
        comment: 'Penyampaian materi akuntansi dasar tersusun rapi dari konsep hingga latihan.',
        isVisible: true
      }
    ]
  },
  {
    trainerCode: 'TRN-007',
    email: 'herman.saputra@pelatih.test',
    username: 'herman.saputra',
    fullName: 'Herman Saputra',
    avatarUrl: '/images/avatars/7.png',
    education: 'S1',
    institution: 'Universitas Palangka Raya',
    major: 'Sistem Informasi',
    graduationYear: 2020,
    position: 'Pelatih Web & Basis Data',
    experienceYears: 5,
    specialization: 'Laravel, MySQL & Integrasi API',
    description:
      'Fokus pada pengembangan aplikasi web terstruktur, perancangan basis data MySQL, dan penerapan standar keamanan dasar.',
    bio: 'Instruktur teknis untuk pengembangan sistem informasi berbasis web.',
    isVerified: false,
    engagementType: EngagementType.CONTRACT,
    vendorCode: 'VND-BJB-001',
    orgName: 'Akademi Industri Kreatif Borneo',
    engagementStatus: EngagementStatus.ACTIVE,
    expertises: [
      { title: 'Web Development', isPrimary: true },
      { title: 'Laravel', isPrimary: false },
      { title: 'Database', isPrimary: false }
    ],
    ratings: [
      {
        reviewerEmail: 'peserta.andi@mail.test',
        evaluatorSource: EvaluatorSource.PARTICIPANT,
        trainingId: 'TRG-2026-02',
        rating: 4,
        title: 'Perancangan database cukup jelas',
        comment: 'Materi basis data dan relasi tabel cukup lengkap untuk membangun aplikasi CRUD.',
        isVisible: true
      },
      {
        reviewerEmail: 'pegawai.rina@diskop.test',
        evaluatorSource: EvaluatorSource.STAFF,
        trainingId: 'TRG-2026-02',
        rating: 4,
        title: 'Kooperatif selama kelas berlangsung',
        comment: 'Koordinasi kelas berjalan baik dan peserta terbantu dalam menyelesaikan tugas praktik.',
        isVisible: false
      }
    ]
  },
  {
    trainerCode: 'TRN-008',
    email: 'rina.kusuma@pelatih.test',
    username: 'rina.kusuma',
    fullName: 'Rina Kusuma',
    avatarUrl: '/images/avatars/8.png',
    education: 'S1',
    institution: 'Universitas Lambung Mangkurat',
    major: 'Ilmu Komunikasi',
    graduationYear: 2018,
    position: 'Pelatih Konten & Pemasaran Digital',
    experienceYears: 6,
    specialization: 'Content Strategy & Social Commerce',
    description:
      'Berpengalaman menyusun kalender konten, copywriting promosi, dan strategi pemasaran media sosial untuk pelaku usaha.',
    bio: 'Pendamping komunikasi digital dan branding produk lokal.',
    isVerified: true,
    engagementType: EngagementType.UNATTACHED,
    vendorCode: null,
    orgName: 'Akademi Industri Kreatif Borneo',
    engagementStatus: EngagementStatus.INACTIVE,
    expertises: [
      { title: 'Digital Marketing', isPrimary: true },
      { title: 'SEO', isPrimary: false }
    ],
    ratings: [
      {
        reviewerEmail: 'peserta.maya@mail.test',
        evaluatorSource: EvaluatorSource.PARTICIPANT,
        trainingId: 'TRG-2026-04',
        rating: 4,
        title: 'Ide konten segar dan aplikatif',
        comment: 'Ide konten kreatif dan penyusunan copywriting promosi mudah diterapkan untuk produk lokal.',
        isVisible: true
      }
    ]
  }
]

const TRAINING_ASSIGNMENTS = [
  { trainingId: 'TRG-2026-01', trainerCode: 'TRN-001', isLead: true, roleNote: 'Koordinator & Instruktur Utama Web' },
  { trainingId: 'TRG-2026-01', trainerCode: 'TRN-007', isLead: false, roleNote: 'Co-Instruktur Basis Data & API' },
  { trainingId: 'TRG-2026-02', trainerCode: 'TRN-007', isLead: true, roleNote: 'Penanggung Jawab Utama Kelas' },
  { trainingId: 'TRG-2026-02', trainerCode: 'TRN-001', isLead: false, roleNote: 'Reviewer Arsitektur Proyek' },
  { trainingId: 'TRG-2026-03', trainerCode: 'TRN-002', isLead: true, roleNote: 'Lead Mentor Kewirausahaan' },
  { trainingId: 'TRG-2026-03', trainerCode: 'TRN-006', isLead: false, roleNote: 'Instruktur Pencatatan Keuangan' },
  { trainingId: 'TRG-2026-04', trainerCode: 'TRN-003', isLead: true, roleNote: 'Lead Trainer Digital Marketing' },
  { trainingId: 'TRG-2026-04', trainerCode: 'TRN-008', isLead: false, roleNote: 'Instruktur Konten & Sosial Media' },
  { trainingId: 'TRG-2026-05', trainerCode: 'TRN-004', isLead: true, roleNote: 'Penanggung Jawab Administrasi' },
  { trainingId: 'TRG-2026-05', trainerCode: 'TRN-006', isLead: false, roleNote: 'Pendamping Pembukuan Kas' },
  { trainingId: 'TRG-2026-06', trainerCode: 'TRN-005', isLead: true, roleNote: 'Lead Instruktur K3 & Manufaktur' },
  { trainingId: 'TRG-2026-07', trainerCode: 'TRN-006', isLead: true, roleNote: 'Lead Trainer Keuangan UMKM' },
  { trainingId: 'TRG-2026-07', trainerCode: 'TRN-002', isLead: false, roleNote: 'Mentor Strategi Usaha' }
]

const REVIEWER_SEEDS = [
  { email: 'peserta.andi@mail.test', username: 'rev.andi.setiawan', fullName: 'Andi Setiawan', avatarUrl: '/images/avatars/13.png' },
  { email: 'peserta.maya@mail.test', username: 'rev.maya.sari', fullName: 'Maya Sari', avatarUrl: '/images/avatars/14.png' },
  { email: 'peserta.rafi@mail.test', username: 'rev.rafi.pratama', fullName: 'Rafi Pratama', avatarUrl: '/images/avatars/15.png' },
  { email: 'peserta.salsa@mail.test', username: 'rev.salsa.maharani', fullName: 'Salsa Maharani', avatarUrl: '/images/avatars/16.png' },
  { email: 'pegawai.rina@diskop.test', username: 'rev.rina.wulandari', fullName: 'Rina Wulandari', avatarUrl: '/images/avatars/9.png' },
  { email: 'pegawai.budi@diskop.test', username: 'rev.budi.santoso.staff', fullName: 'Budi Santoso (Staf)', avatarUrl: '/images/avatars/10.png' },
  { email: 'mitra.banua@vendor.test', username: 'rev.banua.digital', fullName: 'PT Banua Digital', avatarUrl: '/images/avatars/11.png' },
  { email: 'mitra.karya@vendor.test', username: 'rev.karya.mandiri', fullName: 'CV Karya Mandiri', avatarUrl: '/images/avatars/12.png' }
]

async function resolveUniqueUsername(
  prisma: PrismaClient,
  desiredUsername: string,
  email: string,
  fallbackPrefix: string
): Promise<string> {
  const existingByEmail = await prisma.user.findUnique({
    where: { email },
    select: { id: true, username: true }
  })

  if (existingByEmail?.username) {
    return existingByEmail.username
  }

  const existingByUsername = await prisma.user.findUnique({
    where: { username: desiredUsername },
    select: { id: true }
  })

  if (!existingByUsername) {
    return desiredUsername
  }

  const prefixed = `${fallbackPrefix}.${desiredUsername}`
  const existingPrefixed = await prisma.user.findUnique({
    where: { username: prefixed },
    select: { id: true }
  })

  return existingPrefixed ? `${prefixed}.${Date.now()}` : prefixed
}

export async function seedInstructors(prisma: PrismaClient, adminUserId?: string) {
  const actorId = adminUserId ?? null

  const reviewers = await Promise.all(
    REVIEWER_SEEDS.map(async r => {
      const safeUsername = await resolveUniqueUsername(prisma, r.username, r.email, 'rev')

      const u = await prisma.user.upsert({
        where: { email: r.email },
        update: { fullName: r.fullName, isActive: true },
        create: {
          email: r.email,
          username: safeUsername,
          fullName: r.fullName,
          status: UserStatus.ACTIVE,
          isActive: true
        }
      })

      await prisma.profile.upsert({
        where: { userId: u.id },
        update: { avatarUrl: r.avatarUrl },
        create: {
          userId: u.id,
          avatarUrl: r.avatarUrl,
          regencyName: 'Kota Banjarbaru',
          provinceName: 'Kalimantan Selatan'
        }
      })

      return u
    })
  )

  const reviewerByEmail = new Map(
    reviewers
      .filter((u): u is NonNullable<typeof u> & { email: string } => Boolean(u.email))
      .map(u => [u.email, u.id])
  )

  const [allVendors, allOrgs, allExpertises, allTrainings] = await Promise.all([
    prisma.vendor.findMany({ select: { id: true, vendorCode: true } }),
    prisma.organization.findMany({ select: { id: true, name: true } }),
    prisma.expertise.findMany({ select: { id: true, name: true } }),
    prisma.training.findMany({ select: { id: true, code: true } })
  ])

  const vendorMap = new Map(allVendors.map(v => [v.vendorCode, v.id]))
  const orgMap = new Map(allOrgs.map(o => [o.name, o.id]))
  const expertiseMap = new Map(allExpertises.map(e => [e.name, e.id]))
  const trainingIdByCode = new Map(allTrainings.map(tr => [tr.code, tr.id]))
  const trainerIdByCode = new Map<string, string>()

  for (const t of INSTRUCTOR_SEEDS) {
    const isActive = t.engagementStatus === EngagementStatus.ACTIVE
    const safeUsername = await resolveUniqueUsername(prisma, t.username, t.email, 'trn')

    const user = await prisma.user.upsert({
      where: { email: t.email },
      update: {
        username: safeUsername,
        fullName: t.fullName,
        isActive,
        status: isActive ? UserStatus.ACTIVE : UserStatus.INACTIVE
      },
      create: {
        email: t.email,
        username: safeUsername,
        fullName: t.fullName,
        isActive,
        status: isActive ? UserStatus.ACTIVE : UserStatus.INACTIVE,
        createdById: actorId
      }
    })

    await prisma.profile.upsert({
      where: { userId: user.id },
      update: { avatarUrl: t.avatarUrl },
      create: {
        userId: user.id,
        avatarUrl: t.avatarUrl,
        regencyName: 'Kota Banjarbaru',
        provinceName: 'Kalimantan Selatan'
      }
    })

    const vendorId = t.vendorCode ? (vendorMap.get(t.vendorCode) ?? null) : null
    const organizationId = t.orgName ? (orgMap.get(t.orgName) ?? null) : null

    const trainerProfile = await prisma.trainerProfile.upsert({
      where: { userId: user.id },
      update: {
        trainerCode: t.trainerCode,
        education: t.education,
        institution: t.institution,
        major: t.major,
        graduationYear: t.graduationYear,
        position: t.position,
        experienceYears: t.experienceYears,
        specialization: t.specialization,
        description: t.description,
        bio: t.bio,
        isVerified: t.isVerified,
        engagementType: t.engagementType,
        vendorId,
        organizationId,
        organizationName: t.orgName ?? null,
        engagementStatus: t.engagementStatus
      },
      create: {
        userId: user.id,
        trainerCode: t.trainerCode,
        education: t.education,
        institution: t.institution,
        major: t.major,
        graduationYear: t.graduationYear,
        position: t.position,
        experienceYears: t.experienceYears,
        specialization: t.specialization,
        description: t.description,
        bio: t.bio,
        isVerified: t.isVerified,
        engagementType: t.engagementType,
        vendorId,
        organizationId,
        organizationName: t.orgName ?? null,
        engagementStatus: t.engagementStatus
      }
    })

    trainerIdByCode.set(t.trainerCode, trainerProfile.id)

    for (const exp of t.expertises) {
      const expertiseId = expertiseMap.get(exp.title)
      if (!expertiseId) continue

      await prisma.trainerExpertise.upsert({
        where: {
          trainerProfileId_expertiseId: {
            trainerProfileId: trainerProfile.id,
            expertiseId
          }
        },
        update: {
          isPrimary: exp.isPrimary,
          assignedById: actorId
        },
        create: {
          trainerProfileId: trainerProfile.id,
          expertiseId,
          isPrimary: exp.isPrimary,
          assignedById: actorId
        }
      })
    }

    const docTypes = [TrainerDocumentType.KOMPETENSI, TrainerDocumentType.PELATIHAN]
    for (let i = 0; i < docTypes.length; i++) {
      const docType = docTypes[i]
      const existingDoc = await prisma.trainerDocument.findFirst({
        where: { trainerProfileId: trainerProfile.id, documentType: docType }
      })

      if (!existingDoc) {
        await prisma.trainerDocument.create({
          data: {
            trainerProfileId: trainerProfile.id,
            documentType: docType,
            title: `${docType === TrainerDocumentType.KOMPETENSI ? 'Sertifikat Kompetensi' : 'Riwayat Pelatihan'} - ${t.fullName}`,
            description: `Dokumen pendukung untuk ${t.position}`,
            fileUrl: `/uploads/trainers/${t.trainerCode.toLowerCase()}-${docType.toLowerCase()}.pdf`,
            fileName: `${t.trainerCode.toLowerCase()}-${docType.toLowerCase()}.pdf`,
            fileSize: 245000 + i * 50000,
            mimeType: 'application/pdf',
            status: t.isVerified ? TrainerDocumentStatus.VERIFIED : TrainerDocumentStatus.NEW,
            verifiedById: t.isVerified ? actorId : null,
            verifiedAt: t.isVerified ? new Date() : null
          }
        })
      }
    }

    for (const r of t.ratings) {
      const reviewerId = reviewerByEmail.get(r.reviewerEmail) ?? null
      const resolvedTrainingId = trainingIdByCode.get(r.trainingId) ?? null

      const existingRating = await prisma.trainerRating.findFirst({
        where: {
          trainerProfileId: trainerProfile.id,
          reviewerId,
          trainingId: resolvedTrainingId,
          evaluatorSource: r.evaluatorSource
        }
      })

      if (!existingRating) {
        await prisma.trainerRating.create({
          data: {
            trainerProfileId: trainerProfile.id,
            reviewerId,
            evaluatorSource: r.evaluatorSource,
            trainingId: resolvedTrainingId,
            rating: r.rating,
            title: r.title,
            comment: r.comment,
            isVisible: r.isVisible
          }
        })
      } else {
        await prisma.trainerRating.update({
          where: { id: existingRating.id },
          data: {
            rating: r.rating,
            title: r.title,
            comment: r.comment,
            isVisible: r.isVisible
          }
        })
      }
    }
  }

  // Favorit pelatih
  const favoritePairs = [
    { reviewerEmail: 'peserta.andi@mail.test', trainerCode: 'TRN-001' },
    { reviewerEmail: 'peserta.andi@mail.test', trainerCode: 'TRN-003' },
    { reviewerEmail: 'peserta.maya@mail.test', trainerCode: 'TRN-002' },
    { reviewerEmail: 'peserta.maya@mail.test', trainerCode: 'TRN-001' },
    { reviewerEmail: 'peserta.rafi@mail.test', trainerCode: 'TRN-005' },
    { reviewerEmail: 'peserta.salsa@mail.test', trainerCode: 'TRN-004' }
  ]

  for (const fav of favoritePairs) {
    const reviewerId = reviewerByEmail.get(fav.reviewerEmail)
    const trainerProfileId = trainerIdByCode.get(fav.trainerCode)
    if (!reviewerId || !trainerProfileId) continue

    await prisma.trainerFavorite.upsert({
      where: {
        userId_trainerProfileId: {
          userId: reviewerId,
          trainerProfileId
        }
      },
      update: {},
      create: {
        userId: reviewerId,
        trainerProfileId
      }
    })
  }

  // Assignment pelatihan
  for (const item of TRAINING_ASSIGNMENTS) {
    const trainingId = trainingIdByCode.get(item.trainingId)
    const trainerProfileId = trainerIdByCode.get(item.trainerCode)
    if (!trainingId || !trainerProfileId) continue

    await prisma.trainingInstructor.upsert({
      where: {
        trainingId_trainerProfileId: {
          trainingId,
          trainerProfileId
        }
      },
      update: {
        isLead: item.isLead,
        roleNote: item.roleNote,
        assignedById: actorId
      },
      create: {
        trainingId,
        trainerProfileId,
        isLead: item.isLead,
        roleNote: item.roleNote,
        assignedById: actorId
      }
    })
  }

  // Sinkronisasi totalTrainings, totalParticipants, rating, totalReviews dari relasi database
  for (const [, trainerProfileId] of trainerIdByCode.entries()) {
    const [assignments, ratingAgg] = await Promise.all([
      prisma.trainingInstructor.findMany({
        where: { trainerProfileId },
        select: { trainingId: true }
      }),
      prisma.trainerRating.aggregate({
        where: { trainerProfileId },
        _avg: { rating: true },
        _count: { id: true }
      })
    ])

    const trainingIds = assignments.map(a => a.trainingId)
    let uniqueParticipants = 0

    if (trainingIds.length > 0) {
      const distinctRows = await prisma.trainingParticipant.findMany({
        where: {
          trainingId: { in: trainingIds },
          attendanceStatus: { not: 'CANCELLED' }
        },
        distinct: ['userId'],
        select: { userId: true }
      })
      uniqueParticipants = distinctRows.length
    }

    await prisma.trainerProfile.update({
      where: { id: trainerProfileId },
      data: {
        totalTrainings: trainingIds.length,
        totalParticipants: uniqueParticipants,
        rating: Number((ratingAgg._avg.rating ?? 0).toFixed(2)),
        totalReviews: ratingAgg._count.id
      }
    })
  }

  console.log(`✅ Seeded ${INSTRUCTOR_SEEDS.length} instructors & relations`)
}
