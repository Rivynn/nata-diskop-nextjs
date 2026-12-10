import fs from 'node:fs'
import path from 'node:path'

import bcrypt from 'bcryptjs'

import {
  AssessmentStatus,
  AttendanceCheckInMethod,
  CertificateStatus,
  EngagementStatus,
  EngagementType,
  EvaluatorSource,
  MouStatus,
  PanelType,
  ParticipantAttendanceStatus,
  ParticipantVerificationStatus,
  PrismaClient,
  RegistrationStatus,
  SessionAttendanceStatus,
  TrainingInstructorRole,
  TrainingLevel,
  TrainingMethod,
  TrainingSessionStatus,
  TrainingStatus,
  UserStatus,
  VendorStatus
} from '@/generated/prisma/client'

type VendorAccountSeed = {
  vendorCode: string
  companyName: string
  industrySector: string
  city: string
  address: string
  contactPerson: string
  contactRole: string
  contactEmail: string
  contactPhone: string
  accountUsername: string
  accountPassword: string
  mouNumber: string
  mouStartDate: string
  mouEndDate: string
}

const VENDOR_ACCOUNTS: VendorAccountSeed[] = [
  {
    vendorCode: 'VND-2026-0001',
    companyName: 'CV Borneo Kreasi Edukasi',
    industrySector: 'Jasa Pelatihan & Konsultansi SDM',
    city: 'Banjarbaru',
    address: 'Jl. Trikora No. 88, RT 04/RW 02, Sungai Besar, Banjarbaru',
    contactPerson: 'Rina Kusumawati',
    contactRole: 'Direktur Operasional',
    contactEmail: 'vendor@nata.com',
    contactPhone: '08115038492',
    accountUsername: 'vendor',
    accountPassword: 'password123',
    mouNumber: 'MOU/NATA/2026/001',
    mouStartDate: '2026-01-01',
    mouEndDate: '2026-12-31'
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
    contactPhone: '081251104421',
    accountUsername: 'vendor_meratus',
    accountPassword: 'password123',
    mouNumber: 'MOU/NATA/2026/002',
    mouStartDate: '2026-02-01',
    mouEndDate: '2027-01-31'
  }
]

const VENDOR_TRAINERS = [
  {
    vendorCode: 'VND-2026-0001',
    email: 'trainer.borneo1@nata.com',
    username: 'trainer_borneo1',
    fullName: 'Ahmad Syahputra, M.Kom.',
    trainerCode: 'TRN-VND-001',
    position: 'Lead Business Coach',
    specialization: 'Digitalisasi Operasional UMKM & E-Commerce',
    bio: 'Praktisi transformasi digital dan pendamping UMKM mitra CV Borneo Kreasi Edukasi.',
    experienceYears: 7
  },
  {
    vendorCode: 'VND-2026-0001',
    email: 'trainer.borneo2@nata.com',
    username: 'trainer_borneo2',
    fullName: 'Rina Marlina, S.E., M.M.',
    trainerCode: 'TRN-VND-002',
    position: 'Senior Finance & Packaging Trainer',
    specialization: 'Manajemen Keuangan Koperasi & Standarisasi Ekspor',
    bio: 'Konsultan penyusunan laporan keuangan koperasi dan standarisasi kemasan ekspor produk lokal.',
    experienceYears: 9
  },
  {
    vendorCode: 'VND-2026-0002',
    email: 'trainer.meratus1@nata.com',
    username: 'trainer_meratus1',
    fullName: 'Dimas Pradipta, S.T.',
    trainerCode: 'TRN-VND-003',
    position: 'Cloud & Web Engineering Mentor',
    specialization: 'Pengembangan Aplikasi Web & Keamanan Data UMKM',
    bio: 'Mentor bootcamp teknologi informasi dari PT Meratus Digital Nusantara.',
    experienceYears: 6
  }
]

type DummyCandidateSeed = {
  email: string
  username: string
  fullName: string
  phone: string
  regencyName: string
  education: string
  major: string
  institution: string
  occupation: string
  businessName: string
  businessField: string
}

const VENDOR_CANDIDATES: DummyCandidateSeed[] = [
  {
    email: 'nabila.lulusan@example.com',
    username: 'nabila_bjb',
    fullName: 'Nabila Azzahra',
    phone: '081251900101',
    regencyName: 'Kota Banjarbaru',
    education: 'D4/S1',
    major: 'Manajemen Informatika',
    institution: 'Politeknik Negeri Banjarmasin',
    occupation: 'Pelaku UMKM / Wirausaha',
    businessName: 'Banua Digital Craft',
    businessField: 'Kriya & Pemasaran Digital'
  },
  {
    email: 'fajar.lulusan@example.com',
    username: 'fajar_bjm',
    fullName: 'Fajar Ramadhan',
    phone: '081251900102',
    regencyName: 'Kota Banjarmasin',
    education: 'D4/S1',
    major: 'Akuntansi',
    institution: 'Universitas Lambung Mangkurat',
    occupation: 'Karyawan Swasta',
    businessName: 'Koperasi Karya Maju',
    businessField: 'Keuangan & Jasa'
  },
  {
    email: 'putri.lulusan@example.com',
    username: 'putri_mtp',
    fullName: 'Putri Wulandari',
    phone: '081251900103',
    regencyName: 'Kabupaten Banjar',
    education: 'SMA/SMK/MA',
    major: 'Desain Komunikasi Visual',
    institution: 'SMKN 1 Martapura',
    occupation: 'Pelaku UMKM / Wirausaha',
    businessName: 'Sasirangan Kemuning Indah',
    businessField: 'Fashion Tradisional'
  },
  {
    email: 'bagas.lulusan@example.com',
    username: 'bagas_bjb',
    fullName: 'Bagas Prakoso',
    phone: '081251900104',
    regencyName: 'Kota Banjarbaru',
    education: 'D1/D2/D3',
    major: 'Teknik Komputer',
    institution: 'Polihasnur',
    occupation: 'Pencari Kerja',
    businessName: '-',
    businessField: 'Teknologi Informasi'
  },
  {
    email: 'amelia.lulusan@example.com',
    username: 'amelia_bjb',
    fullName: 'Amelia Safitri',
    phone: '081251900105',
    regencyName: 'Kota Banjarbaru',
    education: 'D4/S1',
    major: 'Teknologi Pangan',
    institution: 'Universitas Lambung Mangkurat',
    occupation: 'Pelaku UMKM / Wirausaha',
    businessName: 'Dapur Rempah Borneo',
    businessField: 'Kuliner & Olahan Pangan'
  },
  {
    email: 'reza.lulusan@example.com',
    username: 'reza_bjm',
    fullName: 'Reza Mahendra',
    phone: '081251900106',
    regencyName: 'Kota Banjarmasin',
    education: 'D4/S1',
    major: 'Ekonomi Pembangunan',
    institution: 'Universitas Lambung Mangkurat',
    occupation: 'Karyawan Swasta',
    businessName: 'Sentra Niaga Kalimantan',
    businessField: 'Distribusi & Ritel'
  },
  {
    email: 'tasya.lulusan@example.com',
    username: 'tasya_bjb',
    fullName: 'Tasya Nadia Putri',
    phone: '081251900107',
    regencyName: 'Kota Banjarbaru',
    education: 'D4/S1',
    major: 'Administrasi Bisnis',
    institution: 'STIE Pancasetia',
    occupation: 'Pelaku UMKM / Wirausaha',
    businessName: 'Kopi Meratus Roastery',
    businessField: 'Minuman & Kuliner'
  }
]

function computeGradeLabel(score: number): string {
  if (score >= 90) return 'Sangat Baik (A)'
  if (score >= 80) return 'Baik (B+)'
  if (score >= 75) return 'Kompeten (B)'

  return 'Belum Lulus'
}

export async function seedVendorDiskopData(prisma: PrismaClient) {
  const defaultPasswordHash = await bcrypt.hash('password123', 10)

  // 1. Pastikan role dasar (VENDOR, TRAINER, PARTICIPANT) tersedia
  const [vendorRole, trainerRole, participantRole] = await Promise.all([
    prisma.role.upsert({
      where: { name: 'VENDOR' },
      update: {
        displayName: 'Mitra Perusahaan (Vendor)',
        panel: PanelType.VENDOR,
        homePath: '/vendor',
        isActive: true
      },
      create: {
        name: 'VENDOR',
        displayName: 'Mitra Perusahaan (Vendor)',
        description: 'External Training Partner / Corporate Vendor',
        panel: PanelType.VENDOR,
        homePath: '/vendor',
        isSystem: true,
        isActive: true
      }
    }),
    prisma.role.upsert({
      where: { name: 'TRAINER' },
      update: { isActive: true },
      create: {
        name: 'TRAINER',
        displayName: 'Instruktur / Pelatih',
        panel: PanelType.TRAINER,
        homePath: '/trainer',
        isSystem: true,
        isActive: true
      }
    }),
    prisma.role.upsert({
      where: { name: 'PARTICIPANT' },
      update: { isActive: true },
      create: {
        name: 'PARTICIPANT',
        displayName: 'Peserta Pelatihan',
        panel: PanelType.PARTICIPANT,
        homePath: '/participant',
        isSystem: true,
        isActive: true
      }
    })
  ])

  const adminUser = await prisma.user.findFirst({
    where: { deletedAt: null, isPrimaryAdmin: true },
    select: { id: true }
  })

  // 2. Seed perusahaan Vendor + MoU + Akun Login Vendor + VendorProfile
  const vendorByCode = new Map<string, { id: number; companyName: string; picUserId: string }>()

  for (const item of VENDOR_ACCOUNTS) {
    const accountHash = await bcrypt.hash(item.accountPassword, 10)

    const vendorUser = await prisma.user.upsert({
      where: { email: item.contactEmail },
      update: {
        username: item.accountUsername,
        fullName: `${item.contactPerson} (${item.companyName})`,
        passwordHash: accountHash,
        status: UserStatus.ACTIVE,
        isActive: true,
        deletedAt: null
      },
      create: {
        email: item.contactEmail,
        username: item.accountUsername,
        fullName: `${item.contactPerson} (${item.companyName})`,
        passwordHash: accountHash,
        status: UserStatus.ACTIVE,
        isActive: true
      }
    })

    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: vendorUser.id, roleId: vendorRole.id } },
      update: { note: `Seeded VENDOR account for ${item.vendorCode}` },
      create: {
        userId: vendorUser.id,
        roleId: vendorRole.id,
        note: `Seeded VENDOR account for ${item.vendorCode}`
      }
    })

    await prisma.profile.upsert({
      where: { userId: vendorUser.id },
      update: {
        phone: item.contactPhone,
        address: item.address,
        regencyName: item.city,
        provinceName: 'Kalimantan Selatan'
      },
      create: {
        userId: vendorUser.id,
        phone: item.contactPhone,
        address: item.address,
        regencyName: item.city,
        provinceName: 'Kalimantan Selatan'
      }
    })

    const vendorRecord = await prisma.vendor.upsert({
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
        status: VendorStatus.ACTIVE,
        deletedAt: null,
        ...(adminUser ? { updatedById: adminUser.id, approvedById: adminUser.id } : {})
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
        status: VendorStatus.ACTIVE,
        approvedAt: new Date(),
        adminNotes: 'Mitra aktif hasil seeder akun & pelatihan vendor',
        ...(adminUser ? { createdById: adminUser.id, approvedById: adminUser.id } : {})
      }
    })

    await prisma.vendorProfile.upsert({
      where: { userId: vendorUser.id },
      update: {
        vendorId: vendorRecord.id,
        position: item.contactRole,
        isPrimaryPic: true
      },
      create: {
        userId: vendorUser.id,
        vendorId: vendorRecord.id,
        position: item.contactRole,
        isPrimaryPic: true
      }
    })

    const existingActiveMou = await prisma.vendorMouDocument.findFirst({
      where: { vendorId: vendorRecord.id, mouNumber: item.mouNumber }
    })

    if (!existingActiveMou) {
      await prisma.vendorMouDocument.create({
        data: {
          vendorId: vendorRecord.id,
          mouNumber: item.mouNumber,
          status: MouStatus.ACTIVE,
          mouStartDate: new Date(item.mouStartDate),
          mouEndDate: new Date(item.mouEndDate),
          fileName: `${item.vendorCode.toLowerCase()}-mou-2026.pdf`,
          fileUrl: `/uploads/mou/${item.vendorCode.toLowerCase()}-mou-2026.pdf`,
          isCurrent: true,
          notes: `Perjanjian kerja sama pelatihan dan penyaluran lulusan ${item.companyName}`
        }
      })
    }

    // Tambahkan 1 arsip MoU periode sebelumnya agar tabel riwayat MoU terlihat lengkap
    const oldMouNum = `${item.mouNumber}-2025`
    const existingOldMou = await prisma.vendorMouDocument.findFirst({
      where: { vendorId: vendorRecord.id, mouNumber: oldMouNum }
    })

    if (!existingOldMou) {
      await prisma.vendorMouDocument.create({
        data: {
          vendorId: vendorRecord.id,
          mouNumber: oldMouNum,
          status: MouStatus.EXPIRED,
          mouStartDate: new Date('2025-01-01'),
          mouEndDate: new Date('2025-12-31'),
          isCurrent: false,
          notes: 'Arsip kerja sama periode tahun sebelumnya (telah diperpanjang)'
        }
      })
    }

    const existingHistCount = await prisma.vendorStatusHistory.count({
      where: { vendorId: vendorRecord.id }
    })

    if (existingHistCount === 0) {
      await prisma.vendorStatusHistory.create({
        data: {
          vendorId: vendorRecord.id,
          fromStatus: VendorStatus.PENDING,
          toStatus: VendorStatus.ACTIVE,
          reason: 'Aktivasi akun mitra dan penandatanganan MoU kerja sama 2026',
          changedById: adminUser?.id ?? null
        }
      })
    }

    vendorByCode.set(item.vendorCode, {
      id: vendorRecord.id,
      companyName: vendorRecord.companyName,
      picUserId: vendorUser.id
    })
  }

  const primaryVendor = vendorByCode.get('VND-2026-0001')!
  const secondVendor = vendorByCode.get('VND-2026-0002')!

  // 3. Seed Instruktur Terikat Vendor (TrainerProfile.vendorId)
  const trainerMap = new Map<string, { trainerProfileId: string; userId: string }>()

  for (const tr of VENDOR_TRAINERS) {
    const vInfo = vendorByCode.get(tr.vendorCode)

    if (!vInfo) continue

    const trUser = await prisma.user.upsert({
      where: { email: tr.email },
      update: {
        username: tr.username,
        fullName: tr.fullName,
        passwordHash: defaultPasswordHash,
        status: UserStatus.ACTIVE,
        isActive: true,
        deletedAt: null
      },
      create: {
        email: tr.email,
        username: tr.username,
        fullName: tr.fullName,
        passwordHash: defaultPasswordHash,
        status: UserStatus.ACTIVE,
        isActive: true
      }
    })

    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: trUser.id, roleId: trainerRole.id } },
      update: {},
      create: { userId: trUser.id, roleId: trainerRole.id, note: `Trainer mitra ${tr.vendorCode}` }
    })

    const tp = await prisma.trainerProfile.upsert({
      where: { userId: trUser.id },
      update: {
        trainerCode: tr.trainerCode,
        vendorId: vInfo.id,
        position: tr.position,
        specialization: tr.specialization,
        bio: tr.bio,
        experienceYears: tr.experienceYears,
        engagementType: EngagementType.CONTRACT,
        engagementStatus: EngagementStatus.ACTIVE,
        isVerified: true
      },
      create: {
        userId: trUser.id,
        trainerCode: tr.trainerCode,
        vendorId: vInfo.id,
        position: tr.position,
        specialization: tr.specialization,
        bio: tr.bio,
        experienceYears: tr.experienceYears,
        engagementType: EngagementType.CONTRACT,
        engagementStatus: EngagementStatus.ACTIVE,
        isVerified: true
      }
    })

    trainerMap.set(tr.trainerCode, { trainerProfileId: tp.id, userId: trUser.id })
  }

  // 4. Seed Kandidat Peserta Dummy
  const candidateMap = new Map<string, { userId: string; seed: DummyCandidateSeed }>()

  for (let i = 0; i < VENDOR_CANDIDATES.length; i += 1) {
    const cand = VENDOR_CANDIDATES[i]

    const candUser = await prisma.user.upsert({
      where: { email: cand.email },
      update: {
        username: cand.username,
        fullName: cand.fullName,
        passwordHash: defaultPasswordHash,
        status: UserStatus.ACTIVE,
        isActive: true,
        deletedAt: null
      },
      create: {
        email: cand.email,
        username: cand.username,
        fullName: cand.fullName,
        passwordHash: defaultPasswordHash,
        status: UserStatus.ACTIVE,
        isActive: true
      }
    })

    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: candUser.id, roleId: participantRole.id } },
      update: {},
      create: { userId: candUser.id, roleId: participantRole.id, note: 'Seeded candidate for vendor' }
    })

    await prisma.profile.upsert({
      where: { userId: candUser.id },
      update: {
        phone: cand.phone,
        regencyName: cand.regencyName,
        provinceName: 'Kalimantan Selatan',
        address: `${cand.regencyName}, Kalimantan Selatan`
      },
      create: {
        userId: candUser.id,
        phone: cand.phone,
        regencyName: cand.regencyName,
        provinceName: 'Kalimantan Selatan',
        address: `${cand.regencyName}, Kalimantan Selatan`
      }
    })

    await prisma.participantProfile.upsert({
      where: { userId: candUser.id },
      update: {
        participantCode: `PST-VND-${String(i + 1).padStart(3, '0')}`,
        education: cand.education,
        major: cand.major,
        institution: cand.institution,
        occupation: cand.occupation,
        businessName: cand.businessName,
        businessField: cand.businessField,
        verificationStatus: ParticipantVerificationStatus.VERIFIED
      },
      create: {
        userId: candUser.id,
        participantCode: `PST-VND-${String(i + 1).padStart(3, '0')}`,
        education: cand.education,
        major: cand.major,
        institution: cand.institution,
        occupation: cand.occupation,
        businessName: cand.businessName,
        businessField: cand.businessField,
        verificationStatus: ParticipantVerificationStatus.VERIFIED
      }
    })

    candidateMap.set(cand.email, { userId: candUser.id, seed: cand })
  }

  // Pastikan kategori tersedia
  const category = await prisma.trainingCategory.upsert({
    where: { slug: 'kewirausahaan-digital' },
    update: { name: 'Kewirausahaan & Digital', isActive: true, deletedAt: null },
    create: {
      name: 'Kewirausahaan & Digital',
      slug: 'kewirausahaan-digital',
      description: 'Program kerja sama pengembangan kompetensi UMKM & koperasi',
      isActive: true
    }
  })

  // 5. Seed Pelatihan Kolaborasi Vendor + Sesi + Peserta + Penilaian + Sertifikat + Rating Trainer
  const trainingsSeed = [
    {
      code: 'VND-TRN-2026-01',
      slug: 'bootcamp-operasional-digitalisasi-umkm-borneo-2026',
      title: 'Bootcamp Manajemen Operasional & Digitalisasi Bisnis UMKM',
      batchLabel: 'Batch 1 - 2026',
      shortDescription:
        'Pelatihan intensif kolaborasi DISKOP & CV Borneo Kreasi Edukasi untuk menyiapkan talenta operasional UMKM siap salur.',
      vendorId: primaryVendor.id,
      status: TrainingStatus.COMPLETED,
      method: TrainingMethod.HYBRID,
      level: TrainingLevel.INTERMEDIATE,
      startDate: new Date('2026-03-02T09:00:00Z'),
      endDate: new Date('2026-03-10T16:00:00Z'),
      trainerCodes: ['TRN-VND-001', 'TRN-VND-002'],
      sessions: [
        { num: 1, title: 'Pemetaan Alur Operasional & SOP Bisnis', status: TrainingSessionStatus.COMPLETED },
        { num: 2, title: 'Digitalisasi Katalog & Pemasaran Omnichannel', status: TrainingSessionStatus.COMPLETED },
        { num: 3, title: 'Praktik Pengelolaan Pesanan & Layanan Pelanggan', status: TrainingSessionStatus.COMPLETED },
        { num: 4, title: 'Presentasi Studi Kasus & Uji Kompetensi Akhir', status: TrainingSessionStatus.COMPLETED }
      ],
      participants: [
        {
          email: 'nabila.lulusan@example.com',
          task: 95,
          exam: 94,
          practice: 97,
          final: 95.6,
          passed: true,
          feedback: 'Performa luar biasa, unggul pada strategi digitalisasi & presentasi studi kasus.',
          certNo: 'CERT/VND/2026/001',
          rating: 5,
          ratingTitle: 'Pelatihan sangat aplikatif',
          ratingComment: 'Pendampingan praktik dari instruktur CV Borneo Kreasi Edukasi sangat terstruktur.'
        },
        {
          email: 'fajar.lulusan@example.com',
          task: 90,
          exam: 91,
          practice: 93,
          final: 91.5,
          passed: true,
          feedback: 'Analisis KPI operasional sangat tajam dan siap ditempatkan di posisi koordinator.',
          certNo: 'CERT/VND/2026/002',
          rating: 5,
          ratingTitle: 'Materi terukur dan realistis',
          ratingComment: 'Banyak studi kasus industri nyata yang langsung bisa diimplementasikan.'
        },
        {
          email: 'putri.lulusan@example.com',
          task: 88,
          exam: 85,
          practice: 91,
          final: 88.4,
          passed: true,
          feedback: 'Kreativitas eksekusi katalog dan branding visual sangat menonjol.',
          certNo: 'CERT/VND/2026/003',
          rating: 5,
          ratingTitle: 'Mentor responsif dan komunikatif',
          ratingComment: 'Umpan balik pada sesi praktik membuat desain produk usaha jauh lebih rapi.'
        },
        {
          email: 'amelia.lulusan@example.com',
          task: 84,
          exam: 82,
          practice: 86,
          final: 84.2,
          passed: true,
          feedback: 'Konsisten menyelesaikan seluruh tugas dan menguasai alur pencatatan.',
          certNo: 'CERT/VND/2026/004',
          rating: 4,
          ratingTitle: 'Materi lengkap',
          ratingComment: 'Waktu praktik sudah pas dan mentor membantu sampai tuntas.'
        },
        {
          email: 'bagas.lulusan@example.com',
          task: 79,
          exam: 77,
          practice: 81,
          final: 79.1,
          passed: true,
          feedback: 'Memenuhi standar kompetensi dasar operasional digital.',
          certNo: 'CERT/VND/2026/005',
          rating: 4,
          ratingTitle: 'Cukup mudah diikuti',
          ratingComment: 'Penjelasan step-by-step jelas untuk pemula maupun tingkat menengah.'
        },
        {
          email: 'reza.lulusan@example.com',
          task: 62,
          exam: 65,
          practice: 64,
          final: 63.5,
          passed: false,
          feedback: 'Belum memenuhi skor minimum kelulusan (75); disarankan mengulang ujian praktik.',
          certNo: null,
          rating: null,
          ratingTitle: null,
          ratingComment: null
        }
      ]
    },
    {
      code: 'VND-TRN-2026-02',
      slug: 'standarisasi-kemasan-pemasaran-ekspor-borneo-2026',
      title: 'Pelatihan Standarisasi Kemasan & Pemasaran Ekspor Produk Lokal',
      batchLabel: 'Batch 2 - 2026',
      shortDescription:
        'Program peningkatan mutu kemasan dan strategi penetrasi pasar ritel modern bersama mitra vendor.',
      vendorId: primaryVendor.id,
      status: TrainingStatus.COMPLETED,
      method: TrainingMethod.OFFLINE,
      level: TrainingLevel.INTERMEDIATE,
      startDate: new Date('2026-05-04T09:00:00Z'),
      endDate: new Date('2026-05-08T16:00:00Z'),
      trainerCodes: ['TRN-VND-002'],
      sessions: [
        { num: 1, title: 'Regulasi Label Pangan, Halal & Izin Edar', status: TrainingSessionStatus.COMPLETED },
        { num: 2, title: 'Desain Kemasan Siap Masuk Ritel Modern', status: TrainingSessionStatus.COMPLETED },
        { num: 3, title: 'Pitching Produk & Negosiasi dengan Buyer', status: TrainingSessionStatus.COMPLETED }
      ],
      participants: [
        {
          email: 'tasya.lulusan@example.com',
          task: 93,
          exam: 90,
          practice: 95,
          final: 93.1,
          passed: true,
          feedback: 'Prototipe kemasan kopi dinilai terbaik dan siap dipasarkan ke ritel modern.',
          certNo: 'CERT/VND/2026/101',
          rating: 5,
          ratingTitle: 'Sangat berdampak untuk produk lokal',
          ratingComment: 'Evaluasi langsung dari Bu Rina sangat membantu standar kelayakan ritel.'
        },
        {
          email: 'amelia.lulusan@example.com',
          task: 89,
          exam: 88,
          practice: 90,
          final: 89.2,
          passed: true,
          feedback: 'Struktur informasi gizi dan label produk sangat akurat.',
          certNo: 'CERT/VND/2026/102',
          rating: 5,
          ratingTitle: 'Praktik langsung ke kemasan nyata',
          ratingComment: 'Penjelasan regulasi BPOM dan PIRT disajikan sangat ringkas.'
        },
        {
          email: 'putri.lulusan@example.com',
          task: 86,
          exam: 84,
          practice: 87,
          final: 85.9,
          passed: true,
          feedback: 'Konsep packaging craft rapi dan komunikatif.',
          certNo: 'CERT/VND/2026/103',
          rating: 4,
          ratingTitle: 'Inspiratif untuk pengrajin',
          ratingComment: 'Referensi supplier kemasan sangat membantu pelaku UMKM.'
        },
        {
          email: 'nabila.lulusan@example.com',
          task: 82,
          exam: 81,
          practice: 84,
          final: 82.6,
          passed: true,
          feedback: 'Menguasai teknik storytelling produk dengan baik.',
          certNo: 'CERT/VND/2026/104',
          rating: 5,
          ratingTitle: 'Sesi pitching sangat seru',
          ratingComment: 'Melatih kepercayaan diri saat menawarkan produk ke mitra perusahaan.'
        }
      ]
    },
    {
      code: 'VND-TRN-2026-03',
      slug: 'kelas-akuntansi-koperasi-modern-borneo-2026',
      title: 'Kelas Intensif Akuntansi & Laporan Keuangan Koperasi Modern',
      batchLabel: 'Batch 3 - 2026',
      shortDescription:
        'Pelatihan kolaborasi aktif untuk pembekalan staf administrasi keuangan koperasi dan UMKM binaan.',
      vendorId: primaryVendor.id,
      status: TrainingStatus.ONGOING,
      method: TrainingMethod.HYBRID,
      level: TrainingLevel.BEGINNER,
      startDate: new Date('2026-11-25T09:00:00Z'),
      endDate: new Date('2026-12-22T16:00:00Z'),
      trainerCodes: ['TRN-VND-002', 'TRN-VND-001'],
      sessions: [
        { num: 1, title: 'Siklus Akuntansi Dasar & Jurnal Transaksi', status: TrainingSessionStatus.COMPLETED },
        { num: 2, title: 'Penyusunan Neraca & Arus Kas Bulanan', status: TrainingSessionStatus.COMPLETED },
        { num: 3, title: 'Simulasi Pelaporan Keuangan Berbasis Sistem', status: TrainingSessionStatus.SCHEDULED },
        { num: 4, title: 'Uji Kompetensi & Evaluasi Penyaluran', status: TrainingSessionStatus.SCHEDULED }
      ],
      participants: [
        {
          email: 'fajar.lulusan@example.com',
          task: 88,
          exam: null,
          practice: null,
          final: null,
          passed: false,
          feedback: null,
          certNo: null,
          rating: null,
          ratingTitle: null,
          ratingComment: null
        },
        {
          email: 'bagas.lulusan@example.com',
          task: 81,
          exam: null,
          practice: null,
          final: null,
          passed: false,
          feedback: null,
          certNo: null,
          rating: null,
          ratingTitle: null,
          ratingComment: null
        },
        {
          email: 'reza.lulusan@example.com',
          task: 76,
          exam: null,
          practice: null,
          final: null,
          passed: false,
          feedback: null,
          certNo: null,
          rating: null,
          ratingTitle: null,
          ratingComment: null
        }
      ]
    },
    {
      code: 'VND-TRN-2026-04',
      slug: 'fullstack-web-security-meratus-2026',
      title: 'Bootcamp Pengembangan Web & Keamanan Data UMKM',
      batchLabel: 'Batch 1 - 2026',
      shortDescription:
        'Pelatihan teknis kolaborasi PT Meratus Digital Nusantara untuk talenta IT siap kerja.',
      vendorId: secondVendor.id,
      status: TrainingStatus.COMPLETED,
      method: TrainingMethod.ONLINE,
      level: TrainingLevel.ADVANCED,
      startDate: new Date('2026-06-08T09:00:00Z'),
      endDate: new Date('2026-06-15T16:00:00Z'),
      trainerCodes: ['TRN-VND-003'],
      sessions: [
        { num: 1, title: 'Arsitektur API & Validasi Input Aman', status: TrainingSessionStatus.COMPLETED },
        { num: 2, title: 'Deployment & Pengamanan Aplikasi Web', status: TrainingSessionStatus.COMPLETED }
      ],
      participants: [
        {
          email: 'bagas.lulusan@example.com',
          task: 91,
          exam: 89,
          practice: 94,
          final: 91.6,
          passed: true,
          feedback: 'Memiliki pemahaman teknis yang solid dalam keamanan endpoint REST API.',
          certNo: 'CERT/VND/2026/201',
          rating: 5,
          ratingTitle: 'Materi teknis mendalam',
          ratingComment: 'Banyak praktik langsung audit kode dan konfigurasi autentikasi.'
        },
        {
          email: 'nabila.lulusan@example.com',
          task: 87,
          exam: 85,
          practice: 89,
          final: 87.2,
          passed: true,
          feedback: 'Cepat beradaptasi dan rapi dalam menyusun dokumentasi API.',
          certNo: 'CERT/VND/2026/202',
          rating: 5,
          ratingTitle: 'Sangat relevan untuk karier tech',
          ratingComment: 'Mentor memberikan review kode secara detail.'
        }
      ]
    }
  ]

  for (const cfg of trainingsSeed) {
    const training = await prisma.training.upsert({
      where: { code: cfg.code },
      update: {
        slug: cfg.slug,
        title: cfg.title,
        batchLabel: cfg.batchLabel,
        shortDescription: cfg.shortDescription,
        categoryId: category.id,
        vendorId: cfg.vendorId,
        isCollaborative: true,
        level: cfg.level,
        method: cfg.method,
        status: cfg.status,
        startDate: cfg.startDate,
        endDate: cfg.endDate,
        quota: 25,
        passingScore: 75,
        assessmentEnabled: true,
        certificateEnabled: true,
        isPublished: true,
        registrationOpen: (cfg.status as TrainingStatus) === TrainingStatus.OPEN,
        requirements: ['Minimal lulusan SMA/SMK sederajat', 'Melampirkan KTP aktif', 'Berkomitmen mengikuti pelatihan hingga selesai'],
        benefits: ['Sertifikat Kompetensi', 'Rekap Nilai & Pemeringkatan', 'Peluang Penyaluran Mitra Vendor'],
        deletedAt: null
      },
      create: {
        code: cfg.code,
        slug: cfg.slug,
        title: cfg.title,
        batchLabel: cfg.batchLabel,
        shortDescription: cfg.shortDescription,
        description: cfg.shortDescription,
        categoryId: category.id,
        vendorId: cfg.vendorId,
        isCollaborative: true,
        level: cfg.level,
        method: cfg.method,
        status: cfg.status,
        startDate: cfg.startDate,
        endDate: cfg.endDate,
        quota: 25,
        passingScore: 75,
        assessmentEnabled: true,
        certificateEnabled: true,
        isPublished: true,
        registrationOpen: (cfg.status as TrainingStatus) === TrainingStatus.OPEN,
        requirements: ['Minimal lulusan SMA/SMK sederajat', 'Melampirkan KTP aktif', 'Berkomitmen mengikuti pelatihan hingga selesai'],
        benefits: ['Sertifikat Kompetensi', 'Rekap Nilai & Pemeringkatan', 'Peluang Penyaluran Mitra Vendor']
      }
    })

    // Assign instructors
    const leadTrainerCode = cfg.trainerCodes[0]
    let leadTrainerUserId: string | null = null

    for (let idx = 0; idx < cfg.trainerCodes.length; idx += 1) {
      const trInfo = trainerMap.get(cfg.trainerCodes[idx])

      if (!trInfo) continue
      if (idx === 0) leadTrainerUserId = trInfo.userId

      await prisma.trainingInstructor.upsert({
        where: {
          trainingId_trainerProfileId: {
            trainingId: training.id,
            trainerProfileId: trInfo.trainerProfileId
          }
        },
        update: {
          isLead: idx === 0,
          role: idx === 0 ? TrainingInstructorRole.HEAD : TrainingInstructorRole.INSTRUCTOR
        },
        create: {
          trainingId: training.id,
          trainerProfileId: trInfo.trainerProfileId,
          isLead: idx === 0,
          role: idx === 0 ? TrainingInstructorRole.HEAD : TrainingInstructorRole.INSTRUCTOR,
          roleNote: idx === 0 ? 'Instruktur Utama Mitra' : 'Co-Instruktur Mitra'
        }
      })
    }

    // Sessions
    const sessionIds: { id: string; status: TrainingSessionStatus }[] = []

    for (const s of cfg.sessions) {
      let existingSession = await prisma.trainingSession.findFirst({
        where: { trainingId: training.id, sessionNumber: s.num }
      })

      if (!existingSession) {
        existingSession = await prisma.trainingSession.create({
          data: {
            trainingId: training.id,
            sessionNumber: s.num,
            title: s.title,
            sessionDate: new Date(cfg.startDate.getTime() + (s.num - 1) * 86400000),
            location:
              cfg.method === TrainingMethod.ONLINE
                ? 'Zoom Meeting Mitra'
                : 'Aula Pelatihan DISKOP Banjarbaru',
            status: s.status
          }
        })
      } else {
        existingSession = await prisma.trainingSession.update({
          where: { id: existingSession.id },
          data: { title: s.title, status: s.status }
        })
      }

      sessionIds.push({ id: existingSession.id, status: s.status })
    }

    // Participants, Registrations, Attendance, Assessments, Certificates, Ratings
    for (let pIdx = 0; pIdx < cfg.participants.length; pIdx += 1) {
      const pSeed = cfg.participants[pIdx]
      const cand = candidateMap.get(pSeed.email)

      if (!cand) continue

      const regCode = `REG-${cfg.code}-${String(pIdx + 1).padStart(2, '0')}`

      await prisma.trainingRegistration.upsert({
        where: {
          trainingId_userId: { trainingId: training.id, userId: cand.userId }
        },
        update: {
          registrationStatus: RegistrationStatus.APPROVED,
          reviewedAt: cfg.startDate
        },
        create: {
          registrationCode: regCode,
          trainingId: training.id,
          userId: cand.userId,
          registrationStatus: RegistrationStatus.APPROVED,
          registeredAt: cfg.startDate,
          reviewedAt: cfg.startDate
        }
      })

      const attStatus =
        cfg.status === TrainingStatus.COMPLETED
          ? pSeed.passed
            ? ParticipantAttendanceStatus.COMPLETED
            : ParticipantAttendanceStatus.ATTENDED
          : ParticipantAttendanceStatus.ATTENDED

      const tp = await prisma.trainingParticipant.upsert({
        where: {
          trainingId_userId: { trainingId: training.id, userId: cand.userId }
        },
        update: { attendanceStatus: attStatus },
        create: {
          trainingId: training.id,
          userId: cand.userId,
          attendanceStatus: attStatus,
          joinedAt: cfg.startDate
        }
      })

      // Session Attendance for completed sessions
      for (const sess of sessionIds) {
        if (sess.status !== TrainingSessionStatus.COMPLETED) continue

        await prisma.sessionAttendance.upsert({
          where: {
            sessionId_participantId: { sessionId: sess.id, participantId: tp.id }
          },
          update: {
            status: SessionAttendanceStatus.PRESENT,
            method: AttendanceCheckInMethod.MANUAL_TRAINER
          },
          create: {
            sessionId: sess.id,
            participantId: tp.id,
            status: SessionAttendanceStatus.PRESENT,
            method: AttendanceCheckInMethod.MANUAL_TRAINER,
            checkInAt: cfg.startDate,
            recordedById: leadTrainerUserId
          }
        })
      }

      // Assessment
      if (pSeed.final !== null) {
        const assessment = await prisma.trainingAssessment.upsert({
          where: {
            trainingId_participantId: { trainingId: training.id, participantId: tp.id }
          },
          update: {
            attendanceScore: pSeed.passed ? 100 : 75,
            taskScore: pSeed.task,
            examScore: pSeed.exam,
            practiceScore: pSeed.practice,
            finalScore: pSeed.final,
            gradeLabel: computeGradeLabel(pSeed.final),
            isPassed: pSeed.passed,
            status: pSeed.passed ? AssessmentStatus.PASSED : AssessmentStatus.FAILED,
            feedback: pSeed.feedback,
            gradedById: leadTrainerUserId,
            gradedAt: cfg.endDate
          },
          create: {
            trainingId: training.id,
            participantId: tp.id,
            attendanceScore: pSeed.passed ? 100 : 75,
            taskScore: pSeed.task,
            examScore: pSeed.exam,
            practiceScore: pSeed.practice,
            finalScore: pSeed.final,
            gradeLabel: computeGradeLabel(pSeed.final),
            isPassed: pSeed.passed,
            status: pSeed.passed ? AssessmentStatus.PASSED : AssessmentStatus.FAILED,
            feedback: pSeed.feedback,
            gradedById: leadTrainerUserId,
            gradedAt: cfg.endDate
          }
        })

        // Certificate if passed & certNo present
        if (pSeed.passed && pSeed.certNo) {
          await prisma.trainingCertificate.upsert({
            where: {
              trainingId_participantId: { trainingId: training.id, participantId: tp.id }
            },
            update: {
              certificateNumber: pSeed.certNo,
              assessmentId: assessment.id,
              status: CertificateStatus.ISSUED,
              issuedAt: cfg.endDate
            },
            create: {
              certificateNumber: pSeed.certNo,
              trainingId: training.id,
              participantId: tp.id,
              assessmentId: assessment.id,
              status: CertificateStatus.ISSUED,
              issuedAt: cfg.endDate,
              issuedById: adminUser?.id ?? null
            }
          })
        }
      }

      // Rating instruktur utama dari peserta lulus
      const leadTpInfo = trainerMap.get(leadTrainerCode)

      if (leadTpInfo && pSeed.rating && pSeed.ratingComment) {
        const existingRating = await prisma.trainerRating.findFirst({
          where: {
            trainerProfileId: leadTpInfo.trainerProfileId,
            trainingId: training.id,
            reviewerId: cand.userId
          }
        })

        if (!existingRating) {
          await prisma.trainerRating.create({
            data: {
              trainerProfileId: leadTpInfo.trainerProfileId,
              reviewerId: cand.userId,
              evaluatorSource: EvaluatorSource.PARTICIPANT,
              trainingId: training.id,
              rating: pSeed.rating,
              title: pSeed.ratingTitle,
              comment: pSeed.ratingComment,
              isVisible: true
            }
          })
        }
      }
    }
  }

  // 6. Sinkronkan statistik agregat tiap TrainerProfile mitra
  for (const trInfo of trainerMap.values()) {
    const [ratings, distinctParticipants, assignmentCount] = await Promise.all([
      prisma.trainerRating.findMany({
        where: { trainerProfileId: trInfo.trainerProfileId, isVisible: true },
        select: { rating: true }
      }),
      prisma.trainingParticipant.findMany({
        where: {
          training: {
            deletedAt: null,
            instructors: { some: { trainerProfileId: trInfo.trainerProfileId } }
          }
        },
        select: { userId: true },
        distinct: ['userId']
      }),
      prisma.trainingInstructor.count({
        where: {
          trainerProfileId: trInfo.trainerProfileId,
          training: { deletedAt: null }
        }
      })
    ])

    const totalReviews = ratings.length
    const avgRating =
      totalReviews > 0
        ? Number((ratings.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(2))
        : 4.8

    await prisma.trainerProfile.update({
      where: { id: trInfo.trainerProfileId },
      data: {
        rating: avgRating,
        totalReviews,
        totalTrainings: assignmentCount,
        totalParticipants: distinctParticipants.length
      }
    })
  }

  console.log(
    `✅ Seeded vendor accounts & monitoring data: ${VENDOR_ACCOUNTS.length} vendor accounts (vendor@nata.com, partnership@meratusdigital.id / password123), ${VENDOR_TRAINERS.length} vendor trainers, ${trainingsSeed.length} collaborative trainings`
  )
}

function loadEnvIfNeeded() {
  if (process.env.DATABASE_URL) return

  for (const fileName of ['.env.local', '.env']) {
    const filePath = path.join(process.cwd(), fileName)

    if (!fs.existsSync(filePath)) continue
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/)

    for (const rawLine of lines) {
      const line = rawLine.trim()

      if (!line || line.startsWith('#')) continue
      const eqIdx = line.indexOf('=')

      if (eqIdx === -1) continue
      const key = line.slice(0, eqIdx).trim()
      let val = line.slice(eqIdx + 1).trim()

      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1)
      }

      if (!process.env[key]) {
        process.env[key] = val
      }
    }
  }
}

// Jalankan langsung bila file ini dieksekusi mandiri: `yarn tsx prisma/seed/seed-vendor.ts`
const isDirectRun =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv.some(arg => arg.replace(/\\/g, '/').endsWith('prisma/seed/seed-vendor.ts'))

if (isDirectRun) {
  loadEnvIfNeeded()
  const standalonePrisma = new PrismaClient()

  seedVendorDiskopData(standalonePrisma)
    .then(() => {
      console.log('🎉 Vendor standalone seeding finished.')
    })
    .catch(err => {
      console.error('❌ Vendor standalone seeding failed:', err)
      process.exit(1)
    })
    .finally(async () => {
      await standalonePrisma.$disconnect()
    })
}
