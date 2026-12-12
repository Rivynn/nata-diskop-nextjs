import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'

import {
  DEFAULT_LANDING_PAGE_DTO,
  LandingPageService,
  requireLandingPageAdmin
} from '@/services/landing-page.service'
import { SystemIntegrationError } from '@/services/system-integrations.service'

const mobileStatusEnum = z.enum(['LIVE', 'DEMO', 'MAINTENANCE', 'COMING_SOON', 'DISABLED'])

const mobileUrlSchema = z
  .string()
  .trim()
  .max(500, 'URL maksimal 500 karakter.')
  .refine(val => val === '' || /^https?:\/\//i.test(val) || val.startsWith('/'), {
    message: 'URL APK harus diawali https://, http://, atau path relatif /'
  })

const mobileAppEntrySchema = z.object({
  appId: z.enum(['natata', 'natatih']),
  enabled: z.boolean(),
  name: z.string().trim().min(1).max(60),
  subtitle: z.string().trim().max(120),
  badge: z.string().trim().max(60),
  acronymMeaning: z.string().trim().max(120),
  targetAudience: z.string().trim().max(120),
  description: z.string().trim().max(400),
  versionLabel: z.string().trim().max(40),
  fileSizeLabel: z.string().trim().max(40),
  previewImageUrl: mobileUrlSchema,
  status: mobileStatusEnum,
  statusMessage: z.string().trim().max(260),
  apkDownloadUrl: mobileUrlSchema,
  ctaLabel: z.string().trim().max(60),
  releaseNotes: z.string().trim().max(500),
  features: z.array(z.string().trim().min(1).max(160)).min(1).max(8)
})

const updateMobileAppsSchema = z.object({
  mobileAppsEnabled: z.boolean().optional(),
  mobileApps: z.object({
    badge: z.string().trim().max(80),
    headingPrefix: z.string().trim().max(120),
    headingHighlight: z.string().trim().max(100),
    subheading: z.string().trim().max(360),
    distributionTitle: z.string().trim().max(140),
    distributionNotice: z.string().trim().max(500),
    showInFooter: z.boolean(),
    installSteps: z.array(z.string().trim().min(1).max(240)).min(1).max(5),
    natata: mobileAppEntrySchema,
    natatih: mobileAppEntrySchema
  })
})

export async function GET() {
  const data = await LandingPageService.getLandingPage()

  return NextResponse.json(
    {
      success: true,
      data: {
        mobileAppsEnabled: data.sections.mobileApps,
        mobileApps: data.mobileApps,
        updatedAt: data.updatedAt
      }
    },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } }
  )
}

export async function PUT(request: NextRequest) {
  try {
    const adminId = await requireLandingPageAdmin()
    const rawBody = await request.json().catch(() => null)
    const parsed = updateMobileAppsSchema.safeParse(rawBody)

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || 'Validasi konfigurasi Aplikasi Mobile gagal.'
        },
        { status: 400 }
      )
    }

    const saved = await LandingPageService.saveMobileAppsSettings(adminId, parsed.data, {
      ipAddress: request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? null,
      userAgent: request.headers.get('user-agent') ?? null
    })

    return NextResponse.json({
      success: true,
      message: 'Konfigurasi NataTa & NataTih berhasil disimpan dan aktif di landing page.',
      data: {
        mobileAppsEnabled: saved.sections.mobileApps,
        mobileApps: saved.mobileApps,
        updatedAt: saved.updatedAt
      }
    })
  } catch (error) {
    if (error instanceof SystemIntegrationError) {
      return NextResponse.json(
        {
          success: false,
          message: error.message
        },
        { status: error.statusCode }
      )
    }

    console.error('[PUT /api/cms/mobile-apps]', error)

    return NextResponse.json(
      {
        success: false,
        message: 'Gagal menyimpan pengaturan Aplikasi Mobile.',
        data: {
          mobileAppsEnabled: DEFAULT_LANDING_PAGE_DTO.sections.mobileApps,
          mobileApps: DEFAULT_LANDING_PAGE_DTO.mobileApps
        }
      },
      { status: 500 }
    )
  }
}
