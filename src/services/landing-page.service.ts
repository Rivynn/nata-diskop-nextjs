import { prisma } from '@/libs/prisma'
import { requireAdminUserId, SystemIntegrationError } from '@/services/system-integrations.service'
import type { RequestMeta } from '@/services/auth.service'
import {
  DEFAULT_LANDING_DATA,
  mergeLandingData,
  type LandingPageFullData,
  type PromotionTrainingPublicItem,
  type ShowcaseStatusMode,
  type ShowcaseTrainingConfigItem
} from '@/views/front-pages/landing-page/defaultLandingData'

export type ShowcaseAdminTrainingOption = {
  id: string
  code: string
  slug: string
  title: string
  batchLabel: string | null
  status: string
  isPublished: boolean
  isFeatured: boolean
  registrationOpen: boolean
  startDate: string | null
  endDate: string | null
  registrationStart: string | null
  registrationEnd: string | null
  coverUrl: string | null
  bannerUrl: string | null
  shortDescription: string
  promotionDescription: string | null
  quota: number
  registeredCount: number
  categoryName: string | null
  trainerName: string | null
  trainerAvatar: string | null
}

export type TrainingsShowcaseAdminDTO = {
  landingData: LandingPageDTO
  allTrainings: ShowcaseAdminTrainingOption[]
}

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
  mobileAppsEnabled: boolean
  heroData: unknown
  trustData: unknown
  featuredTrainingData: unknown
  promotionData: unknown
  howItWorksData: unknown
  platformStatsData: unknown
  faqsData: unknown
  contactUsData: unknown
  mobileAppsData: unknown
  updatedAt: Date
}

const PROMOTION_TRAINING_LIMIT = 12

const VALID_SHOWCASE_MODES = new Set<ShowcaseStatusMode>(['AUTO', 'OPEN', 'COMING_SOON'])

function normalizeIsoOrNull(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  const d = new Date(trimmed)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

export function sanitizeShowcaseItems(raw: unknown): ShowcaseTrainingConfigItem[] {
  if (!Array.isArray(raw)) return []

  const seen = new Set<string>()
  const result: ShowcaseTrainingConfigItem[] = []

  for (let i = 0; i < raw.length; i++) {
    const entry = raw[i]
    if (!entry || typeof entry !== 'object') continue
    const obj = entry as Record<string, unknown>
    const trainingId = typeof obj.trainingId === 'string' ? obj.trainingId.trim() : ''
    if (!trainingId || seen.has(trainingId)) continue
    seen.add(trainingId)

    const rawStatus =
      typeof obj.showcaseStatus === 'string' ? obj.showcaseStatus.trim().toUpperCase() : 'AUTO'
    const showcaseStatus: ShowcaseStatusMode = VALID_SHOWCASE_MODES.has(
      rawStatus as ShowcaseStatusMode
    )
      ? (rawStatus as ShowcaseStatusMode)
      : 'AUTO'

    result.push({
      trainingId,
      enabled: typeof obj.enabled === 'boolean' ? obj.enabled : true,
      sortOrder: typeof obj.sortOrder === 'number' && Number.isFinite(obj.sortOrder) ? obj.sortOrder : i,
      showcaseStatus,
      promoBadge: typeof obj.promoBadge === 'string' ? obj.promoBadge.trim().slice(0, 60) : '',
      customDescription:
        typeof obj.customDescription === 'string' ? obj.customDescription.trim().slice(0, 260) : '',
      publishStartAt: normalizeIsoOrNull(obj.publishStartAt),
      publishEndAt: normalizeIsoOrNull(obj.publishEndAt),
      comingSoonReleaseAt: normalizeIsoOrNull(obj.comingSoonReleaseAt),
      ctaLabel: typeof obj.ctaLabel === 'string' ? obj.ctaLabel.trim().slice(0, 60) : ''
    })
  }

  return result
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((item, idx) => ({ ...item, sortOrder: idx }))
}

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
      const delegate = getLandingPageDelegate()
      const row = delegate?.findUnique ? await delegate.findUnique({ where: { key: 'DEFAULT' } }) : null
      const promoJson =
        row?.promotionData && typeof row.promotionData === 'object'
          ? (row.promotionData as Record<string, unknown>)
          : null

      const curatedItems = sanitizeShowcaseItems(promoJson?.showcaseItems)

      if (curatedItems.length > 0) {
        const now = Date.now()
        const activeCurated = curatedItems.filter(item => {
          if (!item.enabled) return false
          if (item.publishStartAt) {
            const startMs = new Date(item.publishStartAt).getTime()
            if (!Number.isNaN(startMs) && now < startMs) return false
          }
          if (item.publishEndAt) {
            const endMs = new Date(item.publishEndAt).getTime()
            if (!Number.isNaN(endMs) && now > endMs) return false
          }
          return true
        })

        if (activeCurated.length === 0) {
          return []
        }

        const targetIds = activeCurated.map(c => c.trainingId)
        const curatedMap = new Map(activeCurated.map(c => [c.trainingId, c]))

        const trainings = await prisma.training.findMany({
          where: {
            deletedAt: null,
            id: { in: targetIds }
          },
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
            categoryId: true,
            instructors: {
              orderBy: [{ isLead: 'desc' }, { assignedAt: 'asc' }],
              take: 1,
              select: {
                trainerProfile: {
                  select: {
                    user: {
                      select: {
                        fullName: true,
                        profile: { select: { avatarUrl: true } }
                      }
                    }
                  }
                }
              }
            }
          }
        })

        const categoryIds = Array.from(
          new Set(trainings.map(t => t.categoryId).filter((id): id is number => typeof id === 'number'))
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
        const trainingMap = new Map(trainings.map(t => [t.id, t]))

        const orderedResults: PromotionTrainingPublicItem[] = []

        for (const id of targetIds) {
          const item = trainingMap.get(id)
          const cfg = curatedMap.get(id)
          if (!item || !cfg) continue

          const cat = typeof item.categoryId === 'number' ? categoryMap.get(item.categoryId) : undefined
          const leadTrainer = item.instructors[0]?.trainerProfile?.user ?? null

          const resolvedShowcaseStatus: ShowcaseStatusMode =
            cfg.showcaseStatus === 'AUTO'
              ? item.status === 'OPEN' && item.registrationOpen
                ? 'OPEN'
                : 'COMING_SOON'
              : cfg.showcaseStatus

          orderedResults.push({
            id: item.id,
            publicId: item.publicId,
            code: item.code,
            slug: item.slug,
            title: item.title,
            batchLabel: item.batchLabel,
            shortDescription: item.shortDescription,
            promotionDescription: cfg.customDescription || item.promotionDescription,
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
            category: cat ? { name: cat.name, slug: cat.slug } : null,
            showcaseStatus: resolvedShowcaseStatus,
            promoBadge: cfg.promoBadge || null,
            publishStartAt: cfg.publishStartAt,
            publishEndAt: cfg.publishEndAt,
            comingSoonReleaseAt: cfg.comingSoonReleaseAt,
            ctaLabel: cfg.ctaLabel || null,
            trainerName: leadTrainer?.fullName || null,
            trainerAvatar: leadTrainer?.profile?.avatarUrl || null
          })

          if (orderedResults.length >= limit) break
        }

        return orderedResults
      }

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
          categoryId: true,
          instructors: {
            orderBy: [{ isLead: 'desc' }, { assignedAt: 'asc' }],
            take: 1,
            select: {
              trainerProfile: {
                select: {
                  user: {
                    select: {
                      fullName: true,
                      profile: { select: { avatarUrl: true } }
                    }
                  }
                }
              }
            }
          }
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
        const leadTrainer = item.instructors[0]?.trainerProfile?.user ?? null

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
          category: cat ? { name: cat.name, slug: cat.slug } : null,
          showcaseStatus: item.status === 'OPEN' && item.registrationOpen ? 'OPEN' : 'COMING_SOON',
          trainerName: leadTrainer?.fullName || null,
          trainerAvatar: leadTrainer?.profile?.avatarUrl || null
        }
      })
    } catch (error) {
      console.error('LandingPageService.getPromotionTrainings failed:', error)

      return []
    }
  }

  static async getTrainingsShowcaseAdminData(): Promise<TrainingsShowcaseAdminDTO> {
    const [landingData, rawTrainings, categories] = await Promise.all([
      this.getLandingPage(),
      prisma.training.findMany({
        where: { deletedAt: null },
        orderBy: [{ createdAt: 'desc' }],
        select: {
          id: true,
          code: true,
          slug: true,
          title: true,
          batchLabel: true,
          status: true,
          isPublished: true,
          isFeatured: true,
          registrationOpen: true,
          startDate: true,
          endDate: true,
          registrationStart: true,
          registrationEnd: true,
          coverUrl: true,
          bannerUrl: true,
          shortDescription: true,
          promotionDescription: true,
          quota: true,
          categoryId: true,
          _count: {
            select: {
              participants: true
            }
          },
          instructors: {
            orderBy: [{ isLead: 'desc' }, { assignedAt: 'asc' }],
            take: 1,
            select: {
              trainerProfile: {
                select: {
                  user: {
                    select: {
                      fullName: true,
                      profile: { select: { avatarUrl: true } }
                    }
                  }
                }
              }
            }
          }
        }
      }),
      prisma.trainingCategory.findMany({
        where: { deletedAt: null },
        select: { id: true, name: true }
      })
    ])

    const categoryMap = new Map(categories.map(c => [c.id, c.name]))

    const allTrainings: ShowcaseAdminTrainingOption[] = rawTrainings.map(t => {
      const leadTrainer = t.instructors[0]?.trainerProfile?.user ?? null

      return {
        id: t.id,
        code: t.code,
        slug: t.slug,
        title: t.title,
        batchLabel: t.batchLabel,
        status: t.status,
        isPublished: t.isPublished,
        isFeatured: t.isFeatured,
        registrationOpen: t.registrationOpen,
        startDate: t.startDate ? t.startDate.toISOString() : null,
        endDate: t.endDate ? t.endDate.toISOString() : null,
        registrationStart: t.registrationStart ? t.registrationStart.toISOString() : null,
        registrationEnd: t.registrationEnd ? t.registrationEnd.toISOString() : null,
        coverUrl: t.coverUrl,
        bannerUrl: t.bannerUrl,
        shortDescription: t.shortDescription,
        promotionDescription: t.promotionDescription,
        quota: t.quota,
        registeredCount: t._count.participants,
        categoryName: typeof t.categoryId === 'number' ? categoryMap.get(t.categoryId) || null : null,
        trainerName: leadTrainer?.fullName || null,
        trainerAvatar: leadTrainer?.profile?.avatarUrl || null
      }
    })

    return {
      landingData,
      allTrainings
    }
  }

  static async saveTrainingsShowcase(
    adminId: string,
    input: {
      featuredTrainingEnabled?: boolean
      promotionEnabled?: boolean
      featuredTraining?: Record<string, unknown>
      promotion?: Record<string, unknown>
      showcaseItems?: unknown
      syncFeaturedFlag?: boolean
    },
    meta: RequestMeta = {}
  ): Promise<TrainingsShowcaseAdminDTO> {
    const delegate = getLandingPageDelegate()

    if (!delegate?.upsert) {
      throw new SystemIntegrationError(
        'Model database LandingPageConfig belum siap. Jalankan migrasi dan prisma generate terlebih dahulu.',
        500
      )
    }

    const current = await this.getLandingPage()
    const cleanShowcaseItems = sanitizeShowcaseItems(
      input.showcaseItems ?? input.promotion?.showcaseItems ?? current.promotion.showcaseItems ?? []
    )

    const merged = mergeLandingData({
      ...current,
      sections: {
        ...current.sections,
        ...(typeof input.featuredTrainingEnabled === 'boolean'
          ? { featuredTraining: input.featuredTrainingEnabled }
          : {}),
        ...(typeof input.promotionEnabled === 'boolean'
          ? { promotion: input.promotionEnabled }
          : {})
      },
      featuredTraining: input.featuredTraining
        ? { ...current.featuredTraining, ...input.featuredTraining }
        : current.featuredTraining,
      promotion: {
        ...current.promotion,
        ...(input.promotion || {}),
        showcaseItems: cleanShowcaseItems
      }
    })

    await prisma.$transaction(async tx => {
      const txClient = tx as unknown as {
        landingPageConfig: {
          upsert: (args: {
            where: { key: string }
            create: Record<string, unknown>
            update: Record<string, unknown>
          }) => Promise<LandingPageRecord>
        }
      }

      await txClient.landingPageConfig.upsert({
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
          mobileAppsEnabled: merged.sections.mobileApps,
          heroData: merged.hero,
          trustData: merged.trust,
          featuredTrainingData: merged.featuredTraining,
          promotionData: merged.promotion,
          howItWorksData: merged.howItWorks,
          platformStatsData: merged.platformStats,
          faqsData: merged.faqs,
          contactUsData: merged.contactUs,
          mobileAppsData: merged.mobileApps,
          updatedById: adminId
        },
        update: {
          featuredTrainingEnabled: merged.sections.featuredTraining,
          promotionEnabled: merged.sections.promotion,
          featuredTrainingData: merged.featuredTraining,
          promotionData: merged.promotion,
          updatedById: adminId
        }
      })

      if (input.syncFeaturedFlag !== false) {
        const activeShowcaseIds = cleanShowcaseItems.filter(i => i.enabled).map(i => i.trainingId)

        if (activeShowcaseIds.length > 0) {
          await tx.training.updateMany({
            where: { deletedAt: null, id: { in: activeShowcaseIds } },
            data: { isFeatured: true }
          })
        }
      }

      await tx.activityLog.create({
        data: {
          userId: adminId,
          action: 'LANDING_SHOWCASE_UPDATED',
          module: 'CMS_LANDING_PAGE',
          description: `Memperbarui kurasi & jadwal tayang pelatihan showcase (${cleanShowcaseItems.length} item)`,
          metadata: {
            showcaseCount: cleanShowcaseItems.length,
            comingSoonCount: cleanShowcaseItems.filter(i => i.showcaseStatus === 'COMING_SOON').length,
            featuredTrainingEnabled: merged.sections.featuredTraining,
            promotionEnabled: merged.sections.promotion
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null
        }
      })
    })

    return this.getTrainingsShowcaseAdminData()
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
          mobileAppsEnabled: merged.sections.mobileApps,
          heroData: merged.hero,
          trustData: merged.trust,
          featuredTrainingData: merged.featuredTraining,
          promotionData: merged.promotion,
          howItWorksData: merged.howItWorks,
          platformStatsData: merged.platformStats,
          faqsData: merged.faqs,
          contactUsData: merged.contactUs,
          mobileAppsData: merged.mobileApps,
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
          mobileAppsEnabled: merged.sections.mobileApps,
          heroData: merged.hero,
          trustData: merged.trust,
          featuredTrainingData: merged.featuredTraining,
          promotionData: merged.promotion,
          howItWorksData: merged.howItWorks,
          platformStatsData: merged.platformStats,
          faqsData: merged.faqs,
          contactUsData: merged.contactUs,
          mobileAppsData: merged.mobileApps,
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

  static async saveMobileAppsSettings(
    adminId: string,
    input: {
      mobileAppsEnabled?: boolean
      mobileApps?: Record<string, unknown>
    },
    meta: RequestMeta = {}
  ): Promise<LandingPageDTO> {
    const delegate = getLandingPageDelegate()

    if (!delegate?.upsert) {
      throw new SystemIntegrationError(
        'Model database LandingPageConfig belum siap. Jalankan migrasi dan prisma generate terlebih dahulu.',
        500
      )
    }

    const current = await this.getLandingPage()
    const merged = mergeLandingData({
      ...current,
      sections: {
        ...current.sections,
        ...(typeof input.mobileAppsEnabled === 'boolean'
          ? { mobileApps: input.mobileAppsEnabled }
          : {})
      },
      mobileApps: input.mobileApps ?? current.mobileApps
    })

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
          mobileAppsEnabled: merged.sections.mobileApps,
          heroData: merged.hero,
          trustData: merged.trust,
          featuredTrainingData: merged.featuredTraining,
          promotionData: merged.promotion,
          howItWorksData: merged.howItWorks,
          platformStatsData: merged.platformStats,
          faqsData: merged.faqs,
          contactUsData: merged.contactUs,
          mobileAppsData: merged.mobileApps,
          updatedById: adminId
        },
        update: {
          mobileAppsEnabled: merged.sections.mobileApps,
          mobileAppsData: merged.mobileApps,
          updatedById: adminId
        }
      })

      await tx.activityLog.create({
        data: {
          userId: adminId,
          action: 'LANDING_MOBILE_APPS_UPDATED',
          module: 'CMS_LANDING_PAGE',
          description: `Memperbarui konfigurasi Aplikasi Mobile (NaTata: ${merged.mobileApps.natata.status}, NaTatih: ${merged.mobileApps.natatih.status})`,
          metadata: {
            mobileAppsEnabled: merged.sections.mobileApps,
            showInFooter: merged.mobileApps.showInFooter,
            natataStatus: merged.mobileApps.natata.status,
            natataVersion: merged.mobileApps.natata.versionLabel,
            natatihStatus: merged.mobileApps.natatih.status,
            natatihVersion: merged.mobileApps.natatih.versionLabel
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
