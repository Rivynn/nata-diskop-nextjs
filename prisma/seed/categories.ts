import { fakerID_ID as faker } from '@faker-js/faker'
import type { PrismaClient } from '@/generated/prisma/client'

type CategorySeedItem = {
  name: string
  slug: string
  description: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

const CATEGORY_SEEDS: CategorySeedItem[] = [
  {
    name: 'Teknologi & Digital',
    slug: 'teknologi-digital',
    description: 'Pelatihan teknologi informasi, digitalisasi, dan keterampilan digital.',
    isActive: true,
    createdAt: new Date('2026-01-12T08:00:00.000Z'),
    updatedAt: new Date('2026-09-28T08:00:00.000Z')
  },
  {
    name: 'Kewirausahaan',
    slug: 'kewirausahaan',
    description: 'Pelatihan pengembangan usaha, kewirausahaan, dan manajemen bisnis.',
    isActive: true,
    createdAt: new Date('2026-01-15T08:00:00.000Z'),
    updatedAt: new Date('2026-09-25T08:00:00.000Z')
  },
  {
    name: 'Administrasi & Perkantoran',
    slug: 'administrasi-perkantoran',
    description: 'Pelatihan administrasi, pengelolaan dokumen, dan keterampilan perkantoran.',
    isActive: true,
    createdAt: new Date('2026-02-02T08:00:00.000Z'),
    updatedAt: new Date('2026-09-20T08:00:00.000Z')
  },
  {
    name: 'Keuangan',
    slug: 'keuangan',
    description: 'Pelatihan pengelolaan keuangan, pembukuan, dan literasi keuangan.',
    isActive: true,
    createdAt: new Date('2026-02-14T08:00:00.000Z'),
    updatedAt: new Date('2026-09-18T08:00:00.000Z')
  },
  {
    name: 'Pemasaran',
    slug: 'pemasaran',
    description: 'Pelatihan pemasaran, branding, promosi, dan strategi penjualan.',
    isActive: true,
    createdAt: new Date('2026-02-20T08:00:00.000Z'),
    updatedAt: new Date('2026-09-21T08:00:00.000Z')
  },
  {
    name: 'Keterampilan Kerja',
    slug: 'keterampilan-kerja',
    description: 'Pelatihan keterampilan untuk meningkatkan kesiapan dan kompetensi kerja.',
    isActive: true,
    createdAt: new Date('2026-01-28T08:00:00.000Z'),
    updatedAt: new Date('2026-09-30T08:00:00.000Z')
  },
  {
    name: 'Industri & Manufaktur',
    slug: 'industri-manufaktur',
    description: 'Pelatihan teknis dan kompetensi untuk mendukung kebutuhan sektor industri.',
    isActive: true,
    createdAt: new Date('2026-03-04T08:00:00.000Z'),
    updatedAt: new Date('2026-09-15T08:00:00.000Z')
  },
  {
    name: 'UMKM',
    slug: 'umkm',
    description: 'Pelatihan pengembangan kapasitas, produktivitas, dan daya saing UMKM.',
    isActive: true,
    createdAt: new Date('2026-01-20T08:00:00.000Z'),
    updatedAt: new Date('2026-09-27T08:00:00.000Z')
  },
  {
    name: 'Pariwisata',
    slug: 'pariwisata',
    description: 'Pelatihan pariwisata, pelayanan, hospitality, dan ekonomi kreatif.',
    isActive: true,
    createdAt: new Date('2026-03-18T08:00:00.000Z'),
    updatedAt: new Date('2026-09-12T08:00:00.000Z')
  },
  {
    name: 'Pertanian',
    slug: 'pertanian',
    description: 'Pelatihan keterampilan dan peningkatan produktivitas sektor pertanian.',
    isActive: true,
    createdAt: new Date('2026-04-02T08:00:00.000Z'),
    updatedAt: new Date('2026-09-10T08:00:00.000Z')
  }
]

function toSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

export async function seedCategories(
  prisma: PrismaClient,
  adminUserId?: string,
  extraCount = 0
) {
  const actorId = adminUserId ?? null
  const items: CategorySeedItem[] = [...CATEGORY_SEEDS]

  for (let i = 1; i <= extraCount; i++) {
    const label = `${faker.commerce.department()} Terapan ${i}`
    items.push({
      name: label,
      slug: toSlug(label),
      description: `Pelatihan terapan bidang ${label.toLowerCase()} untuk pengembangan kompetensi.`,
      isActive: i % 5 !== 0,
      createdAt: new Date('2026-05-01T08:00:00.000Z'),
      updatedAt: new Date('2026-09-30T08:00:00.000Z')
    })
  }

  for (const item of items) {
    await prisma.trainingCategory.upsert({
      where: { slug: item.slug },
      update: {
        name: item.name,
        description: item.description,
        isActive: item.isActive,
        updatedById: actorId,
        deletedAt: null,
        deletedById: null,
        updatedAt: item.updatedAt
      },
      create: {
        name: item.name,
        slug: item.slug,
        description: item.description,
        isActive: item.isActive,
        createdById: actorId,
        updatedById: actorId,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt
      }
    })
  }

  console.log(`✅ Seeded ${items.length} training categories`)
}
