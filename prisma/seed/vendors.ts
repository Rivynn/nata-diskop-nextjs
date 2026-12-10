import { MouStatus, VendorStatus, type PrismaClient } from '@/generated/prisma/client'

export type SeededVendorsResult = {
  primaryVendorId: number
  vendorIds: number[]
  adminUserId?: string
}

type VendorSeedItem = {
  vendorCode: string
  companyName: string
  industrySector: string
  city: string
  address: string
  contactPerson: string
  contactRole: string
  contactEmail: string
  contactPhone: string
  status: VendorStatus
  adminNotes: string
  historyReason: string
  mou?: {
    mouNumber: string
    status: MouStatus
    mouStartDate: string
    mouEndDate: string
    fileName?: string
    fileUrl?: string
    notes: string
  }
}

const VENDOR_SEEDS: VendorSeedItem[] = [
  {
    vendorCode: 'VND-2026-0001',
    companyName: 'CV Borneo Kreasi Edukasi',
    industrySector: 'Jasa Pelatihan & Konsultansi SDM',
    city: 'Banjarbaru',
    address: 'Jl. Trikora No. 88, RT 04/RW 02, Sungai Besar, Banjarbaru',
    contactPerson: 'Rina Kusumawati',
    contactRole: 'Direktur Operasional',
    contactEmail: 'vendor@nata.com',
    contactPhone: '8115038492',
    status: VendorStatus.ACTIVE,
    adminNotes: 'Data awal mitra vendor terverifikasi oleh sistem seed',
    historyReason: 'Inisialisasi data default vendor aktif',
    mou: {
      mouNumber: 'MOU/NATA/2026/001',
      status: MouStatus.ACTIVE,
      mouStartDate: '2026-01-01',
      mouEndDate: '2026-12-31',
      fileName: 'mou-borneo-kreasi-2026.pdf',
      fileUrl: '/uploads/mou/mou-borneo-kreasi-2026.pdf',
      notes: 'Dokumen MoU tahunan awal vendor default'
    }
  },
  {
    vendorCode: 'VND-2026-0002',
    companyName: 'PT Meratus Digital Nusantara',
    industrySector: 'Teknologi Informasi & Digitalisasi',
    city: 'Banjarmasin',
    address: 'Jl. Lambung Mangkurat No. 114, Kertak Baru Ulu, Banjarmasin',
    contactPerson: 'Hendra Pratama',
    contactRole: 'Head of Partnership',
    contactEmail: 'partnership@meratusdigital.id',
    contactPhone: '81251104421',
    status: VendorStatus.ACTIVE,
    adminNotes: 'Mitra pelatihan literasi digital, keamanan siber, dan pengembangan UMKM',
    historyReason: 'Verifikasi dokumen dan aktivasi kerja sama pelatihan digital',
    mou: {
      mouNumber: 'MOU/NATA/2026/002',
      status: MouStatus.ACTIVE,
      mouStartDate: '2026-02-01',
      mouEndDate: '2027-01-31',
      fileName: 'mou-meratus-digital-2026.pdf',
      fileUrl: '/uploads/mou/mou-meratus-digital-2026.pdf',
      notes: 'MoU program bootcamp dan pendampingan digital UMKM'
    }
  },
  {
    vendorCode: 'VND-2026-0003',
    companyName: 'PT Banua Agribisnis Sejahtera',
    industrySector: 'Agribisnis & Pengolahan Pangan',
    city: 'Kab. Banjar',
    address: 'Jl. A. Yani KM 14,5, Gambut, Kab. Banjar',
    contactPerson: 'Siti Rahmah',
    contactRole: 'Manajer Pengembangan Kemitraan',
    contactEmail: 'kemitraan@banuaagribisnis.co.id',
    contactPhone: '81348902215',
    status: VendorStatus.ACTIVE,
    adminNotes: 'Aktif mendukung pelatihan standar mutu kemasan dan sertifikasi produk olahan',
    historyReason: 'Persetujuan kerja sama pembinaan sentra kuliner dan olahan pangan',
    mou: {
      mouNumber: 'MOU/NATA/2026/003',
      status: MouStatus.ACTIVE,
      mouStartDate: '2026-03-01',
      mouEndDate: '2026-12-31',
      fileName: 'mou-banua-agribisnis-2026.pdf',
      fileUrl: '/uploads/mou/mou-banua-agribisnis-2026.pdf',
      notes: 'MoU pelatihan hilirisasi dan standar kemasan produk'
    }
  },
  {
    vendorCode: 'VND-2026-0004',
    companyName: 'CV Barito Koperasi Mandiri',
    industrySector: 'Pendampingan Koperasi & Akuntansi',
    city: 'Banjarbaru',
    address: 'Jl. Panglima Batur No. 45, Loktabat Utara, Banjarbaru',
    contactPerson: 'Ahmad Fauzi',
    contactRole: 'Senior Consultant',
    contactEmail: 'fauzi@baritokoperasi.id',
    contactPhone: '85249018832',
    status: VendorStatus.PENDING,
    adminNotes: 'Menunggu pemeriksaan kelengkapan legalitas dan draf PKS',
    historyReason: 'Pengajuan pendaftaran mitra baru tahap verifikasi administrasi',
    mou: {
      mouNumber: 'MOU/NATA/2026/004-DRAFT',
      status: MouStatus.DRAFT,
      mouStartDate: '2026-06-01',
      mouEndDate: '2027-05-31',
      notes: 'Draf perjanjian kerja sama pendampingan RAT dan pembukuan koperasi'
    }
  },
  {
    vendorCode: 'VND-2026-0005',
    companyName: 'PT Kaltengsel Logistik & Niaga',
    industrySector: 'Logistik & Rantai Pasok',
    city: 'Banjarmasin',
    address: 'Jl. Trisakti No. 209, Basirih, Banjarmasin',
    contactPerson: 'Dian Pertiwi',
    contactRole: 'HR & Training Lead',
    contactEmail: 'dian.pertiwi@kaltogsellogistik.co.id',
    contactPhone: '81150992104',
    status: VendorStatus.PENDING,
    adminNotes: 'Sedang dijadwalkan klarifikasi teknis kurikulum pelatihan pergudangan',
    historyReason: 'Berkas diterima dan masuk antrean review tim teknis',
    mou: {
      mouNumber: 'MOU/NATA/2026/005-DRAFT',
      status: MouStatus.DRAFT,
      mouStartDate: '2026-07-01',
      mouEndDate: '2027-06-30',
      notes: 'Draf kerja sama pelatihan manajemen logistik dan distribusi'
    }
  },
  {
    vendorCode: 'VND-2026-0006',
    companyName: 'CV Sasirangan Karya Lestari',
    industrySector: 'Kerajinan & Ekonomi Kreatif',
    city: 'Banjarbaru',
    address: 'Jl. Kemuning No. 19, Guntung Paikat, Banjarbaru',
    contactPerson: 'Norhayati',
    contactRole: 'Ketua Pelaksana',
    contactEmail: 'norhayati@sasirangankarya.id',
    contactPhone: '82153007741',
    status: VendorStatus.ACTIVE,
    adminNotes: 'Mitra aktif untuk workshop pewarnaan alami dan pemasaran ekspor kriya',
    historyReason: 'Aktivasi kemitraan pelatihan kriya dan ekspor kreatif',
    mou: {
      mouNumber: 'MOU/NATA/2026/006',
      status: MouStatus.ACTIVE,
      mouStartDate: '2026-04-01',
      mouEndDate: '2026-12-31',
      fileName: 'mou-sasirangan-karya-2026.pdf',
      fileUrl: '/uploads/mou/mou-sasirangan-karya-2026.pdf',
      notes: 'MoU pembinaan pengrajin kain sasirangan dan produk kriya'
    }
  },
  {
    vendorCode: 'VND-2026-0007',
    companyName: 'PT Laut Selatan Energi & Keselamatan',
    industrySector: 'Keselamatan Kerja (K3) & Teknik',
    city: 'Tanah Bumbu',
    address: 'Jl. Kodeco KM 4,5, Batulicin, Tanah Bumbu',
    contactPerson: 'Bambang Hermanto',
    contactRole: 'HSE & Training Manager',
    contactEmail: 'bambang.h@lautselatansafety.co.id',
    contactPhone: '81258013390',
    status: VendorStatus.INACTIVE,
    adminNotes: 'Masa berlaku kerja sama periode sebelumnya telah berakhir; menunggu perpanjangan',
    historyReason: 'Dinonaktifkan sementara karena masa berlaku perjanjian berakhir',
    mou: {
      mouNumber: 'MOU/NATA/2025/011',
      status: MouStatus.EXPIRED,
      mouStartDate: '2025-02-01',
      mouEndDate: '2026-01-31',
      fileName: 'mou-laut-selatan-2025.pdf',
      fileUrl: '/uploads/mou/mou-laut-selatan-2025.pdf',
      notes: 'Dokumen MoU periode 2025-2026 sudah berakhir'
    }
  },
  {
    vendorCode: 'VND-2026-0008',
    companyName: 'CV Cahaya Mitra Mandiri',
    industrySector: 'Jasa Keuangan Mikro & Konsultansi',
    city: 'Martapura',
    address: 'Jl. Ahmad Yani No. 77, Sekumpul, Martapura',
    contactPerson: 'Yusuf Maulana',
    contactRole: 'Koordinator Program',
    contactEmail: 'yusuf@cahayamitra.id',
    contactPhone: '85349120056',
    status: VendorStatus.REJECTED,
    adminNotes: 'Ditolak karena dokumen legalitas lembaga belum memenuhi persyaratan minimum',
    historyReason: 'Pengajuan ditolak setelah verifikasi kelengkapan dokumen legalitas',
    mou: {
      mouNumber: 'MOU/NATA/2026/008-REVOKED',
      status: MouStatus.REVOKED,
      mouStartDate: '2026-05-01',
      mouEndDate: '2026-12-31',
      notes: 'Dibatalkan karena berkas persyaratan tidak terpenuhi'
    }
  }
]

export async function seedVendors(
  prisma: PrismaClient,
  adminUserId?: string
): Promise<SeededVendorsResult> {
  const now = new Date()
  const vendorIds: number[] = []
  let primaryVendorId = 0

  for (let index = 0; index < VENDOR_SEEDS.length; index += 1) {
    const item = VENDOR_SEEDS[index]
    const isApproved = item.status === VendorStatus.ACTIVE

    const existing = await prisma.vendor.findUnique({
      where: { vendorCode: item.vendorCode }
    })

    const vendor = await prisma.vendor.upsert({
      where: { vendorCode: item.vendorCode },
      update: {
        companyName: item.companyName,
        industrySector: item.industrySector,
        city: item.city,
        address: item.address,
        contactPerson: item.contactPerson,
        contactRole: item.contactRole,
        contactEmail: item.contactEmail,
        contactPhone: item.contactPhone,
        status: item.status,
        adminNotes: item.adminNotes,
        ...(adminUserId
          ? {
            updatedById: adminUserId,
            ...(isApproved ? { approvedById: adminUserId, approvedAt: now } : {})
          }
          : isApproved
            ? { approvedAt: now }
            : {})
      },
      create: {
        vendorCode: item.vendorCode,
        companyName: item.companyName,
        industrySector: item.industrySector,
        city: item.city,
        address: item.address,
        contactPerson: item.contactPerson,
        contactRole: item.contactRole,
        contactEmail: item.contactEmail,
        contactPhone: item.contactPhone,
        status: item.status,
        adminNotes: item.adminNotes,
        ...(adminUserId
          ? {
            createdById: adminUserId,
            updatedById: adminUserId,
            ...(isApproved ? { approvedById: adminUserId, approvedAt: now } : {})
          }
          : isApproved
            ? { approvedAt: now }
            : {})
      }
    })

    if (index === 0) {
      primaryVendorId = vendor.id
    }
    vendorIds.push(vendor.id)

    if (!existing) {
      await prisma.vendorStatusHistory.create({
        data: {
          vendorId: vendor.id,
          fromStatus: null,
          toStatus: item.status,
          reason: item.historyReason,
          ...(adminUserId ? { changedById: adminUserId } : {})
        }
      })
    }

    if (item.mou) {
      const existingMou = await prisma.vendorMouDocument.findFirst({
        where: { vendorId: vendor.id, mouNumber: item.mou.mouNumber }
      })

      if (!existingMou) {
        await prisma.vendorMouDocument.create({
          data: {
            vendorId: vendor.id,
            mouNumber: item.mou.mouNumber,
            status: item.mou.status,
            mouStartDate: new Date(item.mou.mouStartDate),
            mouEndDate: new Date(item.mou.mouEndDate),
            fileName: item.mou.fileName ?? null,
            fileUrl: item.mou.fileUrl ?? null,
            isCurrent: true,
            notes: item.mou.notes,
            ...(adminUserId ? { uploadedById: adminUserId, updatedById: adminUserId } : {})
          }
        })
      }
    }
  }

  console.log(`✅ Seeded ${vendorIds.length} vendors successfully`)

  return {
    primaryVendorId,
    vendorIds,
    adminUserId
  }
}
