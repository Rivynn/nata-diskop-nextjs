import type { PrismaClient } from '@/generated/prisma/client'

export type DefaultExpertiseItem = {
  name: string
  slug: string
  color: string
  description?: string
}

export const DEFAULT_EXPERTISES: readonly DefaultExpertiseItem[] = [
  {
    name: 'Programming',
    slug: 'programming',
    color: 'primary',
    description: 'Pemrograman perangkat lunak, logika aplikasi, dan pengembangan sistem.'
  },
  {
    name: 'Web Development',
    slug: 'web-development',
    color: 'info',
    description: 'Pengembangan aplikasi dan situs web modern.'
  },
  {
    name: 'Digital Marketing',
    slug: 'digital-marketing',
    color: 'primary',
    description: 'Strategi pemasaran digital, kampanye daring, dan pertumbuhan penjualan.'
  },
  {
    name: 'Kewirausahaan',
    slug: 'kewirausahaan',
    color: 'success',
    description: 'Pengembangan jiwa wirausaha, ide usaha, dan eksekusi bisnis.'
  },
  {
    name: 'UMKM',
    slug: 'umkm',
    color: 'warning',
    description: 'Pendampingan, legalitas, dan peningkatan kapasitas usaha mikro, kecil, dan menengah.'
  },
  {
    name: 'Keuangan',
    slug: 'keuangan',
    color: 'success',
    description: 'Pengelolaan arus kas, pencatatan keuangan, dan literasi finansial.'
  },
  {
    name: 'Administrasi Perkantoran',
    slug: 'administrasi-perkantoran',
    color: 'info',
    description: 'Tata kelola dokumen, korespondensi, dan operasional perkantoran.'
  },
  {
    name: 'Microsoft Office',
    slug: 'microsoft-office',
    color: 'success',
    description: 'Pengolahan data, dokumen, dan presentasi perkantoran.'
  },
  {
    name: 'K3',
    slug: 'k3',
    color: 'error',
    description: 'Keselamatan dan Kesehatan Kerja serta mitigasi risiko operasional.'
  },
  {
    name: 'Manajemen Bisnis',
    slug: 'manajemen-bisnis',
    color: 'info',
    description: 'Perencanaan strategis, operasional, dan pengelolaan tim usaha.'
  },
  {
    name: 'Industri & Manufaktur',
    slug: 'industri-manufaktur',
    color: 'warning',
    description: 'Proses produksi, efisiensi operasional, dan standar mutu industri.'
  },
  {
    name: 'Desain Grafis',
    slug: 'desain-grafis',
    color: 'secondary',
    description: 'Perancangan visual, identitas merek, dan aset komunikasi digital.'
  }
] as const

export async function seedExpertises(
  prisma: PrismaClient,
  adminUserId?: string,
  extraItems: readonly DefaultExpertiseItem[] = []
) {
  const mergedMap = new Map<string, DefaultExpertiseItem>()

  for (const item of DEFAULT_EXPERTISES) {
    mergedMap.set(item.slug, item)
  }

  for (const item of extraItems) {
    if (!mergedMap.has(item.slug)) {
      mergedMap.set(item.slug, item)
    }
  }

  for (const item of mergedMap.values()) {
    await prisma.expertise.upsert({
      where: { slug: item.slug },
      update: {
        name: item.name,
        color: item.color,
        ...(item.description ? { description: item.description } : {}),
        isActive: true,
        deletedAt: null,
        ...(adminUserId ? { updatedById: adminUserId } : {})
      },
      create: {
        name: item.name,
        slug: item.slug,
        color: item.color,
        ...(item.description ? { description: item.description } : {}),
        isActive: true,
        ...(adminUserId ? { createdById: adminUserId, updatedById: adminUserId } : {})
      }
    })
  }

  console.log(`✅ Seeded ${mergedMap.size} expertises`)
}
