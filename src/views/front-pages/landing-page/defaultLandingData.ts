export type HeroCmsData = {
  titleLine1: string
  titleHighlight: string
  description: string
  helperText: string
  ctaLabel: string
  ctaHref: string
  previewHref: string
  dashboardImageLight: string
  dashboardImageDark: string
  elementsImageLight: string
  elementsImageDark: string
  heroBgLight: string
  heroBgDark: string
  enableParallax: boolean
}

export type TrustItemCms = {
  icon: string
  title: string
  description: string
}

export type TrustCmsData = {
  heading: string
  subheading: string
  items: TrustItemCms[]
}

export type FeaturedTrainingItemCms = {
  iconKey: 'laptop' | 'rocket' | 'paper' | 'check' | 'user' | 'document'
  title: string
  description: string
}

export type FeaturedTrainingCmsData = {
  badge: string
  headingPrefix: string
  headingHighlight: string
  headingSuffix: string
  subheading: string
  items: FeaturedTrainingItemCms[]
}

export type PromotionTrainingItemCms = {
  id: number
  title: string
  category: string
  date: string
  time: string
  description: string
  trainer: string
  trainerAvatar: string
  organizer: string
  image: string
  slug: string
  registration: 'Pendaftaran Dibuka' | 'Segera Dibuka' | string
}

export type ShowcaseStatusMode = 'AUTO' | 'OPEN' | 'COMING_SOON'

export type ShowcaseTrainingConfigItem = {
  trainingId: string
  enabled: boolean
  sortOrder: number
  showcaseStatus: ShowcaseStatusMode
  promoBadge: string
  customDescription: string
  publishStartAt: string | null
  publishEndAt: string | null
  comingSoonReleaseAt: string | null
  ctaLabel: string
}

export type PromotionTrainingPublicItem = {
  id: string
  publicId: string
  code: string
  slug: string
  title: string
  batchLabel: string | null
  shortDescription: string
  promotionDescription: string | null
  bannerDescription: string | null
  coverUrl: string | null
  bannerUrl: string | null
  level: string
  method: string
  status: string
  registrationOpen: boolean
  startDate: string | null
  endDate: string | null
  quota: number
  category: {
    name: string
    slug: string
  } | null
  showcaseStatus?: ShowcaseStatusMode
  promoBadge?: string | null
  publishStartAt?: string | null
  publishEndAt?: string | null
  comingSoonReleaseAt?: string | null
  ctaLabel?: string | null
  trainerName?: string | null
  trainerAvatar?: string | null
}

export type PromotionCmsData = {
  badge: string
  headingHighlight: string
  headingSuffix: string
  subheading: string
  viewAllLabel: string
  viewAllHref: string
  autoplay: boolean
  trainings: PromotionTrainingItemCms[]
  showcaseItems?: ShowcaseTrainingConfigItem[]
}

export type HowItWorksStepCms = {
  number: string
  iconKey: 'search' | 'user' | 'book' | 'check' | 'certificate'
  title: string
  description: string
}

export type HowItWorksCmsData = {
  badge: string
  headingHighlight: string
  headingSuffix: string
  subheading: string
  steps: HowItWorksStepCms[]
}

export type PlatformStatItemCms = {
  title: string
  value: string
  iconKey: 'user' | 'laptop' | 'certificate' | 'check'
  tone: 'primary' | 'success' | 'info' | 'warning'
}

export type PlatformStatsCmsData = {
  items: PlatformStatItemCms[]
}

export type FaqItemCms = {
  id: string
  question: string
  answer: string
  active?: boolean
}

export type FaqsCmsData = {
  badge: string
  headingPrefix: string
  headingHighlight: string
  subheading: string
  illustrationImage: string
  items: FaqItemCms[]
}

export type ContactUsCmsData = {
  badge: string
  headingHighlight: string
  headingSuffix: string
  subheading: string
  cardTitle: string
  cardSubtitle: string
  email: string
  phone: string
  serviceImage: string
  submitLabel: string
}

export type LandingPageFullData = {
  pageTitle: string
  metaDescription: string
  sections: {
    hero: boolean
    trust: boolean
    featuredTraining: boolean
    promotion: boolean
    howItWorks: boolean
    platformStats: boolean
    faqs: boolean
    contactUs: boolean
  }
  hero: HeroCmsData
  trust: TrustCmsData
  featuredTraining: FeaturedTrainingCmsData
  promotion: PromotionCmsData
  howItWorks: HowItWorksCmsData
  platformStats: PlatformStatsCmsData
  faqs: FaqsCmsData
  contactUs: ContactUsCmsData
}

export type LandingPageDTO = LandingPageFullData & {
  promotionTrainings: PromotionTrainingPublicItem[]
  updatedAt: string | null
}

export const DEFAULT_LANDING_DATA: LandingPageFullData = {
  pageTitle: 'DISKOP Kota Banjarbaru — Portal Pelatihan & Kompetensi',
  metaDescription:
    'Platform resmi program pelatihan, pengembangan kompetensi, dan peningkatan kapasitas masyarakat Kota Banjarbaru.',
  sections: {
    hero: true,
    trust: true,
    featuredTraining: true,
    promotion: true,
    howItWorks: true,
    platformStats: true,
    faqs: true,
    contactUs: true
  },
  hero: {
    titleLine1: 'Tingkatkan Kompetensi,',
    titleHighlight: 'Bangun Masa Depan.',
    description:
      'Temukan berbagai program pelatihan yang dirancang untuk meningkatkan keterampilan, mengembangkan kompetensi, dan membuka peluang baru bagi masyarakat Kota Banjarbaru.',
    helperText: 'Mulai belajar',
    ctaLabel: 'Jelajahi Pelatihan',
    ctaHref: '/trainings',
    previewHref: '/pelatihan',
    dashboardImageLight: '/images/front-pages/landing-page/hero-dashboard-diskop.png',
    dashboardImageDark: '/images/front-pages/landing-page/hero-dashboard-dark.png',
    elementsImageLight: '/images/front-pages/landing-page/hero-elements-diskop.png',
    elementsImageDark: '/images/front-pages/landing-page/hero-elements-dark.png',
    heroBgLight: '/images/front-pages/landing-page/hero-bg-diskop.png',
    heroBgDark: '/images/front-pages/landing-page/hero-bg-dark.png',
    enableParallax: true
  },
  trust: {
    heading: 'Platform Pelatihan Pemerintah Kota Banjarbaru',
    subheading:
      'Akses program pelatihan yang terpercaya untuk meningkatkan keterampilan, kompetensi, dan kesiapan menghadapi dunia kerja.',
    items: [
      {
        icon: 'tabler-rosette',
        title: 'Program Terverifikasi',
        description: 'Program pelatihan resmi dan terkurasi untuk mendukung pengembangan kompetensi.'
      },
      {
        icon: 'tabler-user-star',
        title: 'Pelatih Berpengalaman',
        description: 'Belajar bersama pelatih dan instruktur yang memiliki pengalaman di bidangnya.'
      },
      {
        icon: 'tabler-certificate',
        title: 'Sertifikat Resmi',
        description: 'Dapatkan sertifikat sebagai bukti telah menyelesaikan program pelatihan.'
      },
      {
        icon: 'tabler-shield-check',
        title: 'Informasi Terpercaya',
        description: 'Informasi pelatihan dikelola melalui platform resmi Pemerintah Kota Banjarbaru.'
      }
    ]
  },
  featuredTraining: {
    badge: 'Pelatihan Pilihan',
    headingPrefix: '',
    headingHighlight: 'Pelatihan pilihan',
    headingSuffix: 'untuk meningkatkan kompetensi',
    subheading:
      'Temukan berbagai program pelatihan yang dapat membantu meningkatkan keterampilan dan mempersiapkan Anda menghadapi dunia kerja.',
    items: [
      {
        iconKey: 'laptop',
        title: 'Teknologi',
        description:
          'Tingkatkan keterampilan digital dan teknologi melalui program pelatihan yang relevan dengan kebutuhan dunia kerja.'
      },
      {
        iconKey: 'rocket',
        title: 'Kewirausahaan',
        description:
          'Kembangkan kemampuan berwirausaha dan pelajari berbagai keterampilan untuk membangun usaha yang berkelanjutan.'
      },
      {
        iconKey: 'paper',
        title: 'Manajemen',
        description:
          'Pelajari keterampilan manajemen untuk meningkatkan kemampuan profesional dan efektivitas dalam bekerja.'
      },
      {
        iconKey: 'check',
        title: 'Digital',
        description:
          'Bangun kemampuan digital untuk menghadapi perkembangan teknologi dan kebutuhan pekerjaan masa kini.'
      },
      {
        iconKey: 'user',
        title: 'Industri',
        description:
          'Persiapkan diri dengan keterampilan yang dibutuhkan oleh dunia industri dan berbagai sektor pekerjaan.'
      },
      {
        iconKey: 'document',
        title: 'Kompetensi',
        description:
          'Tingkatkan kompetensi dan kemampuan profesional untuk membuka lebih banyak peluang di dunia kerja.'
      }
    ]
  },
  promotion: {
    badge: 'Pelatihan Pilihan',
    headingHighlight: 'Kembangkan',
    headingSuffix: 'kompetensimu',
    subheading:
      'Temukan pelatihan pilihan yang sedang dibuka dan pilih program yang sesuai dengan kebutuhan pengembangan kompetensi Anda.',
    viewAllLabel: 'Lihat Semua Pelatihan',
    viewAllHref: '/trainings',
    autoplay: true,
    trainings: [],
    showcaseItems: []
  },
  howItWorks: {
    badge: 'Perjalanan Kompetensi',
    headingHighlight: 'Temukan peluang,',
    headingSuffix: 'kembangkan kompetensi',
    subheading:
      'Dari memilih pelatihan hingga memperoleh sertifikat, setiap langkah dirancang agar perjalanan belajar Anda lebih mudah.',
    steps: [
      {
        number: '01',
        iconKey: 'search',
        title: 'Temukan',
        description: 'Temukan pelatihan yang sesuai dengan minat dan kebutuhan kompetensi Anda.'
      },
      {
        number: '02',
        iconKey: 'user',
        title: 'Daftar',
        description: 'Pilih program dan lakukan pendaftaran melalui platform DISKOP.'
      },
      {
        number: '03',
        iconKey: 'book',
        title: 'Belajar',
        description: 'Ikuti materi, jadwal, dan seluruh rangkaian kegiatan pelatihan.'
      },
      {
        number: '04',
        iconKey: 'check',
        title: 'Tuntaskan',
        description: 'Selesaikan seluruh materi dan evaluasi sesuai ketentuan program.'
      },
      {
        number: '05',
        iconKey: 'certificate',
        title: 'Bersertifikat',
        description: 'Dapatkan sertifikat sebagai bukti penyelesaian dan kompetensi Anda.'
      }
    ]
  },
  platformStats: {
    items: [
      {
        title: 'Peserta Terdaftar',
        value: '2.5K+',
        iconKey: 'user',
        tone: 'primary'
      },
      {
        title: 'Program Pelatihan',
        value: '120+',
        iconKey: 'laptop',
        tone: 'success'
      },
      {
        title: 'Sertifikat Diterbitkan',
        value: '1.8K+',
        iconKey: 'certificate',
        tone: 'info'
      },
      {
        title: 'Pelatihan Diselesaikan',
        value: '95%',
        iconKey: 'check',
        tone: 'warning'
      }
    ]
  },
  faqs: {
    badge: 'Pertanyaan Umum',
    headingPrefix: 'Punya pertanyaan?',
    headingHighlight: 'Kami bantu jawab',
    subheading:
      'Temukan jawaban atas pertanyaan yang sering ditanyakan seputar pelatihan dan layanan DISKOP.',
    illustrationImage: '/images/front-pages/landing-page/illustration-faq-diskop.png',
    items: [
      {
        id: 'panel1',
        question: 'Siapa saja yang dapat mengikuti pelatihan?',
        answer:
          'Program pelatihan DISKOP dapat diikuti oleh masyarakat sesuai dengan persyaratan dan ketentuan yang ditetapkan pada masing-masing program pelatihan.'
      },
      {
        id: 'panel2',
        question: 'Bagaimana cara mendaftar pelatihan?',
        active: true,
        answer:
          'Pilih program pelatihan yang tersedia, kemudian lakukan pendaftaran melalui platform DISKOP. Pastikan data yang Anda masukkan sudah benar dan memenuhi persyaratan program.'
      },
      {
        id: 'panel3',
        question: 'Apakah semua pelatihan gratis?',
        answer:
          'Ketentuan biaya berbeda pada setiap program. Informasi mengenai biaya atau program pelatihan tanpa biaya akan dicantumkan pada detail masing-masing pelatihan.'
      },
      {
        id: 'panel4',
        question: 'Bagaimana cara mendapatkan sertifikat?',
        answer:
          'Peserta yang telah menyelesaikan seluruh rangkaian pelatihan dan memenuhi persyaratan yang ditentukan dapat memperoleh sertifikat melalui platform DISKOP.'
      },
      {
        id: 'panel5',
        question: 'Bagaimana jika saya tidak dapat mengikuti pelatihan?',
        answer:
          'Ketentuan kehadiran dan pembatalan mengikuti kebijakan masing-masing program. Silakan periksa informasi pelatihan atau pengumuman terkait sebelum melakukan pendaftaran.'
      }
    ]
  },
  contactUs: {
    badge: 'Terhubung dengan DISKOP',
    headingHighlight: 'Mari bangun peluang',
    headingSuffix: 'bersama',
    subheading:
      'Punya kebutuhan pelatihan, ingin mengajukan kerja sama, atau membutuhkan informasi mengenai program DISKOP? Sampaikan kepada kami.',
    cardTitle: 'Sampaikan kebutuhan Anda',
    cardSubtitle:
      'Kami siap menerima pertanyaan, usulan program, maupun pengajuan kerja sama dari masyarakat, instansi, dan dunia usaha.',
    email: 'diskop@banjarbarukota.go.id',
    phone: '(0511) XXX XXXX',
    serviceImage: '/images/front-pages/landing-page/customer-service.png',
    submitLabel: 'Kirim Permintaan'
  }
}

export const DEFAULT_LANDING_PAGE_DTO: LandingPageDTO = {
  ...DEFAULT_LANDING_DATA,
  promotionTrainings: [],
  updatedAt: null
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val)
}

export function mergeLandingData(raw?: Partial<Record<string, unknown>> | null): LandingPageFullData {
  if (!raw) return DEFAULT_LANDING_DATA

  const mergeSection = <T extends Record<string, unknown>>(base: T, override: unknown): T => {
    if (!isPlainObject(override)) return base

    return { ...base, ...override } as T
  }

  const sectionsOverride = isPlainObject(raw.sections) ? raw.sections : {}

  return {
    pageTitle: typeof raw.pageTitle === 'string' && raw.pageTitle ? raw.pageTitle : DEFAULT_LANDING_DATA.pageTitle,
    metaDescription:
      typeof raw.metaDescription === 'string' ? raw.metaDescription : DEFAULT_LANDING_DATA.metaDescription,
    sections: {
      hero: typeof raw.heroEnabled === 'boolean' ? raw.heroEnabled : Boolean(sectionsOverride.hero ?? true),
      trust: typeof raw.trustEnabled === 'boolean' ? raw.trustEnabled : Boolean(sectionsOverride.trust ?? true),
      featuredTraining:
        typeof raw.featuredTrainingEnabled === 'boolean'
          ? raw.featuredTrainingEnabled
          : Boolean(sectionsOverride.featuredTraining ?? true),
      promotion:
        typeof raw.promotionEnabled === 'boolean' ? raw.promotionEnabled : Boolean(sectionsOverride.promotion ?? true),
      howItWorks:
        typeof raw.howItWorksEnabled === 'boolean'
          ? raw.howItWorksEnabled
          : Boolean(sectionsOverride.howItWorks ?? true),
      platformStats:
        typeof raw.platformStatsEnabled === 'boolean'
          ? raw.platformStatsEnabled
          : Boolean(sectionsOverride.platformStats ?? true),
      faqs: typeof raw.faqsEnabled === 'boolean' ? raw.faqsEnabled : Boolean(sectionsOverride.faqs ?? true),
      contactUs:
        typeof raw.contactUsEnabled === 'boolean' ? raw.contactUsEnabled : Boolean(sectionsOverride.contactUs ?? true)
    },
    hero: mergeSection(DEFAULT_LANDING_DATA.hero, raw.heroData ?? raw.hero),
    trust: mergeSection(DEFAULT_LANDING_DATA.trust, raw.trustData ?? raw.trust),
    featuredTraining: mergeSection(
      DEFAULT_LANDING_DATA.featuredTraining,
      raw.featuredTrainingData ?? raw.featuredTraining
    ),
    promotion: mergeSection(DEFAULT_LANDING_DATA.promotion, raw.promotionData ?? raw.promotion),
    howItWorks: mergeSection(DEFAULT_LANDING_DATA.howItWorks, raw.howItWorksData ?? raw.howItWorks),
    platformStats: mergeSection(DEFAULT_LANDING_DATA.platformStats, raw.platformStatsData ?? raw.platformStats),
    faqs: mergeSection(DEFAULT_LANDING_DATA.faqs, raw.faqsData ?? raw.faqs),
    contactUs: mergeSection(DEFAULT_LANDING_DATA.contactUs, raw.contactUsData ?? raw.contactUs)
  }
}
