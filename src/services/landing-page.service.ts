import { prisma } from '@/libs/prisma'
import { requireAdminUserId, SystemIntegrationError } from '@/services/system-integrations.service'
import type { RequestMeta } from '@/services/auth.service'
import {
  DEFAULT_LANDING_DATA,
  mergeLandingData,
  type LandingPageFullData,
  type PromotionTrainingPublicItem
} from '@/views/front-pages/landing-page/defaultLandingData'

export type LandingPageDTO = LandingPageFullData & {
  promotionTrainings: PromotionTrainingPublicItem[]
  updatedAt: string | null
}

export const DEFAULT_LANDING_PAGE_DTO: LandingPageDTO = {
  ...DEFAULT_LANDING_DATA,
  promotionTrainings: [],
  updatedAt: null
}

type LandingPageRecord = {
  pageTitle: string
  metaDescription: string | null
  heroEnabled: boolean
  trustEnabled: boolean
  featuredTrainingEnabled: boolean
  promotionEnabled: boolean
  howItWorksEnabled: boolean
  platformStatsEnabled: boolean
  faqsEnabled: boolean
  contactUsEnabled: boolean
  heroData: unknown
  trustData: unknown
  featuredTrainingData: unknown
  promotionData: unknown
  howItWorksData: unknown
  platformStatsData: unknown
  faqsData: unknown
  contactUsData: unknown
  updatedAt: Date
}

const PROMOTION_TRAINING_LIMIT = 6

function getLandingPageDelegate() {
  const client = prisma as unknown as {
    landingPageConfig?: {
      findUnique?: (args: { where: { key: string } }) => Promise<LandingPageRecord | null>
      upsert?: (args: {
        where: { key: string }
        create: Record<string, unknown>
        update: Record<string, unknown>
      }) => Promise<LandingPageRecord>
    }
  }

  return client.landingPageConfig
}

export async function requireLandingPageAdmin(): Promise<string> {
  return requireAdminUserId()
}

export class LandingPageService {
  static async getPromotionTrainings(limit = PROMOTION_TRAINING_LIMIT): Promise<PromotionTrainingPublicItem[]> {
    try {
      const trainings = await prisma.training.findMany({
        where: {
          deletedAt: null,
          isPublished: true,
          isFeatured: true,
          status: {
            in: ['OPEN', 'ONGOING']
          }
        },
        orderBy: [
          { startDate: 'asc' },
          { createdAt: 'desc' }
        ],
        select: {
          id: true,
          publicId: true,
          code: true,
          slug: true,
          title: true,
          batchLabel: true,
          shortDescription: true,
          promotionDescription: true,
          bannerDescription: true,
          coverUrl: true,
          bannerUrl: true,
          level: true,
          method: true,
          status: true,
          registrationOpen: true,
          startDate: true,
          endDate: true,
          quota: true,
          categoryId: true
        }
      })

      // Prioritaskan pelatihan yang memiliki gambar (bannerUrl atau coverUrl)
      const prioritized = [...trainings]
        .sort((a, b) => {
          const aHasImage = Boolean((a.bannerUrl || a.coverUrl || '').trim()) ? 1 : 0
          const bHasImage = Boolean((b.bannerUrl || b.coverUrl || '').trim()) ? 1 : 0

          return bHasImage - aHasImage
        })
        .slice(0, limit)

      const categoryIds = Array.from(
        new Set(prioritized.map(t => t.categoryId).filter((id): id is number => typeof id === 'number'))
      )

      const categories =
        categoryIds.length > 0
          ? await prisma.trainingCategory.findMany({
            where: {
              id: { in: categoryIds },
              deletedAt: null,
              isActive: true
            },
            select: { id: true, name: true, slug: true }
          })
          : []

      const categoryMap = new Map(categories.map(c => [c.id, c]))

      return prioritized.map(item => {
        const cat = typeof item.categoryId === 'number' ? categoryMap.get(item.categoryId) : undefined

        return {
          id: item.id,
          publicId: item.publicId,
          code: item.code,
          slug: item.slug,
          title: item.title,
          batchLabel: item.batchLabel,
          shortDescription: item.shortDescription,
          promotionDescription: item.promotionDescription,
          bannerDescription: item.bannerDescription,
          coverUrl: item.coverUrl,
          bannerUrl: item.bannerUrl,
          level: item.level,
          method: item.method,
          status: item.status,
          registrationOpen: item.registrationOpen,
          startDate: item.startDate ? item.startDate.toISOString() : null,
          endDate: item.endDate ? item.endDate.toISOString() : null,
          quota: item.quota,
          category: cat ? { name: cat.name, slug: cat.slug } : null
        }
      })
    } catch (error) {
      console.error('LandingPageService.getPromotionTrainings failed:', error)

      return []
    }
  }

  static async getLandingPage(): Promise<LandingPageDTO> {
    try {
      const delegate = getLandingPageDelegate()
      const [row, promotionTrainings] = await Promise.all([
        delegate?.findUnique ? delegate.findUnique({ where: { key: 'DEFAULT' } }) : Promise.resolve(null),
        this.getPromotionTrainings(PROMOTION_TRAINING_LIMIT)
      ])

      if (!row) {
        return {
          ...DEFAULT_LANDING_PAGE_DTO,
          promotionTrainings
        }
      }

      const merged = mergeLandingData(row as unknown as Record<string, unknown>)

      return {
        ...merged,
        promotionTrainings,
        updatedAt: row.updatedAt ? row.updatedAt.toISOString() : null
      }
    } catch (error) {
      console.error('LandingPageService.getLandingPage fallback to default:', error)

      return { ...DEFAULT_LANDING_PAGE_DTO }
    }
  }

  static async saveLandingPage(
    adminId: string,
    input: Partial<Record<string, unknown>>,
    meta: RequestMeta = {}
  ): Promise<LandingPageDTO> {
    const delegate = getLandingPageDelegate()

    if (!delegate?.upsert) {
      throw new SystemIntegrationError(
        'Model database LandingPageConfig belum siap. Jalankan migrasi dan prisma generate terlebih dahulu.',
        500
      )
    }

    const merged = mergeLandingData(input)

    const saved = await prisma.$transaction(async tx => {
      const txClient = tx as unknown as {
        landingPageConfig: {
          upsert: (args: {
            where: { key: string }
            create: Record<string, unknown>
            update: Record<string, unknown>
          }) => Promise<LandingPageRecord>
        }
      }

      const record = await txClient.landingPageConfig.upsert({
        where: { key: 'DEFAULT' },
        create: {
          key: 'DEFAULT',
          pageTitle: merged.pageTitle.trim(),
          metaDescription: merged.metaDescription.trim(),
          heroEnabled: merged.sections.hero,
          trustEnabled: merged.sections.trust,
          featuredTrainingEnabled: merged.sections.featuredTraining,
          promotionEnabled: merged.sections.promotion,
          howItWorksEnabled: merged.sections.howItWorks,
          platformStatsEnabled: merged.sections.platformStats,
          faqsEnabled: merged.sections.faqs,
          contactUsEnabled: merged.sections.contactUs,
          heroData: merged.hero,
          trustData: merged.trust,
          featuredTrainingData: merged.featuredTraining,
          promotionData: merged.promotion,
          howItWorksData: merged.howItWorks,
          platformStatsData: merged.platformStats,
          faqsData: merged.faqs,
          contactUsData: merged.contactUs,
          updatedById: adminId
        },
        update: {
          pageTitle: merged.pageTitle.trim(),
          metaDescription: merged.metaDescription.trim(),
          heroEnabled: merged.sections.hero,
          trustEnabled: merged.sections.trust,
          featuredTrainingEnabled: merged.sections.featuredTraining,
          promotionEnabled: merged.sections.promotion,
          howItWorksEnabled: merged.sections.howItWorks,
          platformStatsEnabled: merged.sections.platformStats,
          faqsEnabled: merged.sections.faqs,
          contactUsEnabled: merged.sections.contactUs,
          heroData: merged.hero,
          trustData: merged.trust,
          featuredTrainingData: merged.featuredTraining,
          promotionData: merged.promotion,
          howItWorksData: merged.howItWorks,
          platformStatsData: merged.platformStats,
          faqsData: merged.faqs,
          contactUsData: merged.contactUs,
          updatedById: adminId
        }
      })

      await tx.activityLog.create({
        data: {
          userId: adminId,
          action: 'LANDING_PAGE_UPDATED',
          module: 'CMS_LANDING_PAGE',
          description: `Memperbarui konten landing page (${merged.pageTitle.trim()})`,
          metadata: {
            pageTitle: merged.pageTitle.trim(),
            sections: merged.sections
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null
        }
      })

      return record
    })

    const [result, promotionTrainings] = await Promise.all([
      Promise.resolve(mergeLandingData(saved as unknown as Record<string, unknown>)),
      this.getPromotionTrainings(PROMOTION_TRAINING_LIMIT)
    ])

    return {
      ...result,
      promotionTrainings,
      updatedAt: saved.updatedAt ? saved.updatedAt.toISOString() : null
    }
  }
}
