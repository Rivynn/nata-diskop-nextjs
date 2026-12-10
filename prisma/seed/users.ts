import bcrypt from 'bcryptjs'

import {
  EmployeeStatus,
  EmployeeType,
  type PrismaClient
} from '@/generated/prisma/client'

type SeedTrainerProfile = {
  trainerCode: string
  specialization?: string
  specialty?: string
  bio: string
  isVerified: boolean
}

type SeedEmployeeData = {
  employeeCode?: string
  employeeType: 'INTERNAL' | 'CONTRACT' | 'INTERNSHIP'
  department?: string
  position?: string
  education?: string
  institution?: string
}

type SeedUserItem = {
  email: string
  username: string
  password: string
  fullName: string
  roleName: string
  isPrimaryAdmin?: boolean
  profile?: {
    nik?: string
    phone?: string
    address?: string
    regencyName?: string
    provinceName?: string
  }
  employee?: SeedEmployeeData
  trainerProfile?: SeedTrainerProfile
  participantProfile?: {
    participantCode?: string
    institution?: string
    education?: string
    graduationYear?: string
    batchLabel?: string
  }
}

const DEFAULT_SEED_USERS: SeedUserItem[] = [
  {
    email: 'admin@nata.com',
    username: 'admin',
    password: 'password123',
    fullName: 'Natasya Deviana',
    roleName: 'ADMIN',
    isPrimaryAdmin: true,
    profile: {
      phone: '085136373842',
      address: 'Jl. Panglima Batur, Kota Banjarbaru',
      regencyName: 'Kota Banjarbaru',
      provinceName: 'Kalimantan Selatan'
    },
    employee: {
      employeeCode: 'EMP-SEED-001',
      employeeType: 'INTERNAL',
      department: 'Bidang Pengembangan SDM & Koperasi',
      position: 'Administrator Sistem',
      education: 'S1',
      institution: 'Universitas Lambung Mangkurat'
    }
  },
  {
    email: 'staff@nata.com',
    username: 'staff',
    password: 'password123',
    fullName: 'Staff Pelatihan DISKOP',
    roleName: 'STAFF',
    profile: {
      phone: '081250000002',
      address: 'Jl. A. Yani KM 33, Kota Banjarbaru',
      regencyName: 'Kota Banjarbaru',
      provinceName: 'Kalimantan Selatan'
    },
    employee: {
      employeeCode: 'EMP-SEED-002',
      employeeType: 'INTERNAL',
      department: 'Bidang Pelatihan & Pemberdayaan',
      position: 'Koordinator Program Pelatihan',
      education: 'S1',
      institution: 'Universitas Lambung Mangkurat'
    }
  },
  {
    email: 'trainer@nata.com',
    username: 'trainer',
    password: 'password123',
    fullName: 'Instruktur Utama DISKOP',
    roleName: 'TRAINER',
    profile: {
      phone: '081250000003',
      address: 'Jl. Trikora, Kota Banjarbaru',
      regencyName: 'Kota Banjarbaru',
      provinceName: 'Kalimantan Selatan'
    },
    trainerProfile: {
      trainerCode: 'TRN-2026-001',
      specialization: 'Manajemen Produksi & Kewirausahaan Industri',
      bio: 'Praktisi dan instruktur tersertifikasi bidang pengembangan UMKM dan manajemen operasional.',
      isVerified: true
    }
  },
  {
    email: 'vendor@nata.com',
    username: 'vendor',
    password: 'password123',
    fullName: 'Mitra Pelatihan Banjarbaru',
    roleName: 'VENDOR',
    profile: {
      phone: '081250000004',
      address: 'Jl. Mistar Cokrokusumo, Kota Banjarbaru',
      regencyName: 'Kota Banjarbaru',
      provinceName: 'Kalimantan Selatan'
    }
  },
  {
    email: 'participant@nata.com',
    username: 'participant',
    password: 'password123',
    fullName: 'Peserta Pelatihan Banjarbaru',
    roleName: 'PARTICIPANT',
    profile: {
      phone: '081250000005',
      address: 'Jl. Kebun Karet, Kota Banjarbaru',
      regencyName: 'Kota Banjarbaru',
      provinceName: 'Kalimantan Selatan'
    },
    participantProfile: {
      participantCode: 'PST-2026-001',
      institution: 'UMKM Banjarbaru',
      education: 'S1',
      graduationYear: '2024',
      batchLabel: 'Angkatan 2026'
    }
  }
]

function toEmployeeTypeEnum(type: SeedEmployeeData['employeeType']): EmployeeType {
  switch (type) {
    case 'CONTRACT':
      return EmployeeType.CONTRACT
    case 'INTERNSHIP':
      return EmployeeType.INTERNSHIP
    default:
      return EmployeeType.INTERNAL
  }
}

export async function seedUsers(prisma: PrismaClient) {
  let adminUserId = ''

  for (const u of DEFAULT_SEED_USERS) {
    const passwordHash = await bcrypt.hash(u.password, 10)

    const createdUser = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        username: u.username,
        fullName: u.fullName,
        passwordHash,
        status: 'ACTIVE',
        isActive: true,
        isPrimaryAdmin: Boolean(u.isPrimaryAdmin),
        deletedAt: null
      },
      create: {
        email: u.email,
        username: u.username,
        fullName: u.fullName,
        passwordHash,
        status: 'ACTIVE',
        isActive: true,
        isPrimaryAdmin: Boolean(u.isPrimaryAdmin)
      }
    })

    if (u.isPrimaryAdmin) {
      adminUserId = createdUser.id
    }

    const role = await prisma.role.findUnique({
      where: { name: u.roleName }
    })

    if (role) {
      await prisma.userRole.upsert({
        where: {
          userId_roleId: {
            userId: createdUser.id,
            roleId: role.id
          }
        },
        update: {
          note: `Seeded role ${u.roleName}`
        },
        create: {
          userId: createdUser.id,
          roleId: role.id,
          note: `Seeded role ${u.roleName}`
        }
      })
    }

    if (u.profile) {
      await prisma.profile.upsert({
        where: { userId: createdUser.id },
        update: {
          nik: u.profile.nik,
          phone: u.profile.phone,
          address: u.profile.address,
          regencyName: u.profile.regencyName,
          provinceName: u.profile.provinceName
        },
        create: {
          userId: createdUser.id,
          nik: u.profile.nik,
          phone: u.profile.phone,
          address: u.profile.address,
          regencyName: u.profile.regencyName,
          provinceName: u.profile.provinceName
        }
      })
    }

    if (u.employee) {
      const mappedType = toEmployeeTypeEnum(u.employee.employeeType)

      await prisma.employee.upsert({
        where: { userId: createdUser.id },
        update: {
          fullName: u.fullName,
          email: u.email,
          phone: u.profile?.phone ?? null,
          address: u.profile?.address ?? null,
          employeeType: mappedType,
          employmentStatus: EmployeeStatus.ACTIVE,
          isActive: true,
          department: u.employee.department ?? null,
          position: u.employee.position ?? null,
          education: u.employee.education ?? null,
          institution: u.employee.institution ?? null,
          deletedAt: null,
          deletedById: null
        },
        create: {
          userId: createdUser.id,
          employeeCode: u.employee.employeeCode ?? null,
          fullName: u.fullName,
          email: u.email,
          phone: u.profile?.phone ?? null,
          address: u.profile?.address ?? null,
          employeeType: mappedType,
          employmentStatus: EmployeeStatus.ACTIVE,
          isActive: true,
          department: u.employee.department ?? null,
          position: u.employee.position ?? null,
          education: u.employee.education ?? null,
          institution: u.employee.institution ?? null
        }
      })
    }

    if (u.trainerProfile) {
      const specializationValue =
        u.trainerProfile.specialization ?? u.trainerProfile.specialty ?? null

      await prisma.trainerProfile.upsert({
        where: {
          userId: createdUser.id
        },
        update: {
          trainerCode: u.trainerProfile.trainerCode,
          specialization: specializationValue,
          bio: u.trainerProfile.bio,
          isVerified: u.trainerProfile.isVerified
        },
        create: {
          userId: createdUser.id,
          trainerCode: u.trainerProfile.trainerCode,
          specialization: specializationValue,
          bio: u.trainerProfile.bio,
          isVerified: u.trainerProfile.isVerified
        }
      })
    }

    if (u.participantProfile) {
      await prisma.participantProfile.upsert({
        where: { userId: createdUser.id },
        update: {
          participantCode: u.participantProfile.participantCode,
          institution: u.participantProfile.institution,
          education: u.participantProfile.education,
          graduationYear: u.participantProfile.graduationYear,
          batchLabel: u.participantProfile.batchLabel
        },
        create: {
          userId: createdUser.id,
          participantCode: u.participantProfile.participantCode,
          institution: u.participantProfile.institution,
          education: u.participantProfile.education,
          graduationYear: u.participantProfile.graduationYear,
          batchLabel: u.participantProfile.batchLabel
        }
      })
    }
  }

  console.log(`✅ Seeded ${DEFAULT_SEED_USERS.length} users`)

  return { adminUserId }
}
