'use client'

import { useEffect } from 'react'

import { MotionConfig } from 'framer-motion'

import type { SystemMode } from '@core/types'
import { useSettings } from '@core/hooks/useSettings'
import { useLandingPageCms } from '@/hooks/useLandingPageCms'

import HeroSection from './HeroSection'
import TrustSection from '@views/front-pages/landing-page/TrustSection'
import AnnouncementsSection from '@views/front-pages/landing-page/AnnouncementsSection'
import FeaturedTrainingSection from '@views/front-pages/landing-page/FeaturedTraining'
import MobileAppsShowcaseSection from '@views/front-pages/landing-page/MobileAppsShowcaseSection'
import PromotionSection from '@views/front-pages/landing-page/PromotionSection'
import HowItWorks from '@views/front-pages/landing-page/HowItWorks'
import PlatformStats from '@views/front-pages/landing-page/PlatformStats'
import Faqs from '@views/front-pages/landing-page/Faqs'
import ContactUs from '@views/front-pages/landing-page/ContactUs'
import { ScrollProgressBar } from '@views/front-pages/landing-page/MotionPrimitives'

type LandingPageWrapperProps = {
  mode: SystemMode
  cmsData?: Partial<Record<string, unknown>> | null
}

const LandingPageWrapper = ({ mode, cmsData }: LandingPageWrapperProps) => {
  const { updatePageSettings } = useSettings()
  const { data } = useLandingPageCms({ initialData: cmsData })

  useEffect(() => {
    return updatePageSettings({
      skin: 'default'
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <MotionConfig reducedMotion='user'>
      <div className='relative bg-backgroundPaper'>
        <ScrollProgressBar />
        {data.sections.hero && <HeroSection mode={mode} />}
        {data.sections.trust && <TrustSection />}
        <AnnouncementsSection />
        {data.sections.featuredTraining && <FeaturedTrainingSection />}
        {data.sections.promotion && <PromotionSection />}
        {data.sections.mobileApps && <MobileAppsShowcaseSection />}
        {data.sections.howItWorks && <HowItWorks />}
        {data.sections.platformStats && <PlatformStats />}
        {data.sections.faqs && <Faqs />}
        {data.sections.contactUs && <ContactUs />}
      </div>
    </MotionConfig>
  )
}

export default LandingPageWrapper
