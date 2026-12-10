import type { PrismaClient } from '@/generated/prisma/client'
import { DEFAULT_LANDING_DATA } from '@/views/front-pages/landing-page/defaultLandingData'

export async function seedLandingPageConfig(prisma: PrismaClient, actorUserId?: string) {
  await prisma.landingPageConfig.upsert({
    where: { key: 'DEFAULT' },
    update: {
      pageTitle: DEFAULT_LANDING_DATA.pageTitle,
      metaDescription: DEFAULT_LANDING_DATA.metaDescription,
      heroEnabled: DEFAULT_LANDING_DATA.sections.hero,
      trustEnabled: DEFAULT_LANDING_DATA.sections.trust,
      featuredTrainingEnabled: DEFAULT_LANDING_DATA.sections.featuredTraining,
      promotionEnabled: DEFAULT_LANDING_DATA.sections.promotion,
      howItWorksEnabled: DEFAULT_LANDING_DATA.sections.howItWorks,
      platformStatsEnabled: DEFAULT_LANDING_DATA.sections.platformStats,
      faqsEnabled: DEFAULT_LANDING_DATA.sections.faqs,
      contactUsEnabled: DEFAULT_LANDING_DATA.sections.contactUs,
      heroData: DEFAULT_LANDING_DATA.hero,
      trustData: DEFAULT_LANDING_DATA.trust,
      featuredTrainingData: DEFAULT_LANDING_DATA.featuredTraining,
      promotionData: DEFAULT_LANDING_DATA.promotion,
      howItWorksData: DEFAULT_LANDING_DATA.howItWorks,
      platformStatsData: DEFAULT_LANDING_DATA.platformStats,
      faqsData: DEFAULT_LANDING_DATA.faqs,
      contactUsData: DEFAULT_LANDING_DATA.contactUs,
      ...(actorUserId ? { updatedById: actorUserId } : {})
    },
    create: {
      key: 'DEFAULT',
      pageTitle: DEFAULT_LANDING_DATA.pageTitle,
      metaDescription: DEFAULT_LANDING_DATA.metaDescription,
      heroEnabled: DEFAULT_LANDING_DATA.sections.hero,
      trustEnabled: DEFAULT_LANDING_DATA.sections.trust,
      featuredTrainingEnabled: DEFAULT_LANDING_DATA.sections.featuredTraining,
      promotionEnabled: DEFAULT_LANDING_DATA.sections.promotion,
      howItWorksEnabled: DEFAULT_LANDING_DATA.sections.howItWorks,
      platformStatsEnabled: DEFAULT_LANDING_DATA.sections.platformStats,
      faqsEnabled: DEFAULT_LANDING_DATA.sections.faqs,
      contactUsEnabled: DEFAULT_LANDING_DATA.sections.contactUs,
      heroData: DEFAULT_LANDING_DATA.hero,
      trustData: DEFAULT_LANDING_DATA.trust,
      featuredTrainingData: DEFAULT_LANDING_DATA.featuredTraining,
      promotionData: DEFAULT_LANDING_DATA.promotion,
      howItWorksData: DEFAULT_LANDING_DATA.howItWorks,
      platformStatsData: DEFAULT_LANDING_DATA.platformStats,
      faqsData: DEFAULT_LANDING_DATA.faqs,
      contactUsData: DEFAULT_LANDING_DATA.contactUs,
      ...(actorUserId ? { updatedById: actorUserId } : {})
    }
  })

  console.log('✅ Seeded default LandingPageConfig')
}
