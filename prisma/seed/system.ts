import { SystemIntegrationKey, type PrismaClient } from '@/generated/prisma/client'

export async function seedSystemDefaults(prisma: PrismaClient, adminUserId?: string) {
  await prisma.systemGeneralSetting.upsert({
    where: { key: 'DEFAULT' },
    update: {
      applicationName: 'Diskop',
      institutionName: 'Diskop',
      ...(adminUserId ? { updatedById: adminUserId } : {})
    },
    create: {
      key: 'DEFAULT',
      applicationName: 'Diskop',
      institutionName: 'Dinas Koperasi dan UMKM',
      email: 'info@nata.com',
      phoneNumber: '0511-4772100',
      address: 'Jl. Panglima Batur Timur No. 18, Loktabat Utara, Kota Banjarbaru, Kalimantan Selatan',
      description: 'Sistem manajemen pelatihan, mitra vendor, penilaian, dan sertifikasi terpadu.',
      ...(adminUserId ? { updatedById: adminUserId } : {})
    }
  })

  const integrations: Array<{ key: SystemIntegrationKey; title: string; subtitle: string }> = [
    { key: SystemIntegrationKey.WHATSAPP, title: 'WhatsApp Gateway', subtitle: 'Notifikasi & pesan WhatsApp' },
    { key: SystemIntegrationKey.TELEGRAM, title: 'Telegram Bot', subtitle: 'Notifikasi & pairing Telegram' },
    { key: SystemIntegrationKey.DISCORD, title: 'Discord Webhook', subtitle: 'Alert kanal Discord' },
    { key: SystemIntegrationKey.EMAIL, title: 'Email SMTP', subtitle: 'Pengiriman email & notifikasi' },
    { key: SystemIntegrationKey.BROWSER, title: 'Browser Push', subtitle: 'Notifikasi real-time browser' },
    { key: SystemIntegrationKey.WEBHOOK, title: 'Custom Webhook', subtitle: 'Integrasi event eksternal' }
  ]

  for (const item of integrations) {
    await prisma.systemIntegration.upsert({
      where: { key: item.key },
      update: {
        title: item.title,
        subtitle: item.subtitle,
        ...(adminUserId ? { updatedById: adminUserId } : {})
      },
      create: {
        key: item.key,
        title: item.title,
        subtitle: item.subtitle,
        isConnected: false,
        isEnabled: false,
        ...(adminUserId ? { updatedById: adminUserId } : {})
      }
    })
  }

  console.log('✅ Seeded system general settings & integrations')
}
