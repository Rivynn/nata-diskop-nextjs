import { fakerID_ID as faker } from '@faker-js/faker'
import bcrypt from 'bcryptjs'

import {
  EmployeeStatus,
  EmployeeType,
  Gender,
  UserStatus,
  type PrismaClient
} from '@/generated/prisma/client'

type RawEmployeeItem = {
  id: number
  name: string
  username: string
  email: string | null
  phone: string | null
  avatar: string | null
  nik: string | null
  nip: string | null
  gender?: Gender
  birthPlace?: string
  birthDate?: string
  position: string | null
  employeeType: 'internal' | 'contract' | 'internship'
  employmentStartDate: string | null
  employmentEndDate: string | null
  education: string | null
  institution: string | null
  status: 'Aktif' | 'Nonaktif' | 'Menunggu Aktivasi'
}

const RAW_EMPLOYEES: RawEmployeeItem[] = [
  {
    id: 1,
    name: 'Ahmad Fauzan',
    username: 'ahmad.fauzan',
    email: 'ahmad.fauzan@banjarbarukota.go.id',
    phone: '+62 851 3637 3842',
    avatar: '/images/avatars/1.png',
    nik: '6372011508950001',
    nip: '198905152014011001',
    gender: Gender.MALE,
    birthPlace: 'Banjarbaru',
    birthDate: '1989-05-15',
    position: 'Kepala Subbagian Program',
    employeeType: 'internal',
    employmentStartDate: '2014-01-15',
    employmentEndDate: null,
    education: 'S1',
    institution: 'Universitas Lambung Mangkurat',
    status: 'Aktif'
  },
  {
    id: 2,
    name: 'Siti Rahma',
    username: 'siti.rahma',
    email: 'siti.rahma@banjarbarukota.go.id',
    phone: '+62 852 1142 7391',
    avatar: '/images/avatars/2.png',
    nik: '6372015203920002',
    nip: '199203122018012002',
    gender: Gender.FEMALE,
    birthPlace: 'Banjarmasin',
    birthDate: '1992-03-12',
    position: 'Analis Kebijakan',
    employeeType: 'internal',
    employmentStartDate: '2018-01-12',
    employmentEndDate: null,
    education: 'S1',
    institution: 'Universitas Lambung Mangkurat',
    status: 'Aktif'
  },
  {
    id: 3,
    name: 'Rudi Hartono',
    username: 'rudi.hartono',
    email: 'rudi.hartono@banjarbarukota.go.id',
    phone: '+62 853 2281 4930',
    avatar: '/images/avatars/3.png',
    nik: '6372011807940003',
    nip: '199407182021031003',
    gender: Gender.MALE,
    birthPlace: 'Martapura',
    birthDate: '1994-07-18',
    position: 'Pengelola Program Pelatihan',
    employeeType: 'internal',
    employmentStartDate: '2021-03-18',
    employmentEndDate: null,
    education: 'S1',
    institution: 'Universitas Lambung Mangkurat',
    status: 'Aktif'
  },
  {
    id: 4,
    name: 'Nurul Hidayah',
    username: 'nurul.hidayah',
    email: 'nurul.hidayah@banjarbarukota.go.id',
    phone: '+62 856 3412 9821',
    avatar: '/images/avatars/4.png',
    nik: '6372014508960004',
    nip: '199612052023022004',
    gender: Gender.FEMALE,
    birthPlace: 'Banjarbaru',
    birthDate: '1996-12-05',
    position: 'Staf Administrasi',
    employeeType: 'internal',
    employmentStartDate: '2023-02-20',
    employmentEndDate: null,
    education: 'D3',
    institution: 'Politeknik Negeri Banjarmasin',
    status: 'Aktif'
  },
  {
    id: 5,
    name: 'Fajar Maulana',
    username: 'fajar.maulana',
    email: 'fajar.maulana@banjarbarukota.go.id',
    phone: '+62 857 4521 6382',
    avatar: '/images/avatars/5.png',
    nik: '6372012108970005',
    nip: '199708212024011005',
    gender: Gender.MALE,
    birthPlace: 'Pelaihari',
    birthDate: '1997-08-21',
    position: 'Staf Pelayanan',
    employeeType: 'internal',
    employmentStartDate: '2024-01-10',
    employmentEndDate: null,
    education: 'S1',
    institution: 'Universitas Islam Kalimantan',
    status: 'Aktif'
  },
  {
    id: 6,
    name: 'Dewi Lestari',
    username: 'dewi.lestari',
    email: 'dewi.lestari@banjarbarukota.go.id',
    phone: '+62 858 5173 2941',
    avatar: '/images/avatars/6.png',
    nik: '6372015806950006',
    nip: '199506182022022006',
    gender: Gender.FEMALE,
    birthPlace: 'Banjarbaru',
    birthDate: '1995-06-18',
    position: 'Staf Administrasi',
    employeeType: 'internal',
    employmentStartDate: '2022-02-14',
    employmentEndDate: null,
    education: 'D3',
    institution: 'Politeknik Negeri Banjarmasin',
    status: 'Aktif'
  },
  {
    id: 7,
    name: 'Budi Santoso',
    username: 'budi.santoso',
    email: 'budi.santoso@banjarbarukota.go.id',
    phone: '+62 859 6721 4830',
    avatar: '/images/avatars/7.png',
    nik: '6372011408870007',
    nip: '198807142013021007',
    gender: Gender.MALE,
    birthPlace: 'Banjarmasin',
    birthDate: '1988-07-14',
    position: 'Analis Perencanaan',
    employeeType: 'internal',
    employmentStartDate: '2013-02-11',
    employmentEndDate: null,
    education: 'S1',
    institution: 'Universitas Lambung Mangkurat',
    status: 'Aktif'
  },
  {
    id: 8,
    name: 'Maya Sari',
    username: 'maya.sari',
    email: 'maya.sari@banjarbarukota.go.id',
    phone: '+62 852 7319 2654',
    avatar: '/images/avatars/8.png',
    nik: '6372016301940008',
    nip: '199104232016032008',
    gender: Gender.FEMALE,
    birthPlace: 'Banjarbaru',
    birthDate: '1991-04-23',
    position: 'Pengelola Data dan Informasi',
    employeeType: 'internal',
    employmentStartDate: '2016-03-20',
    employmentEndDate: null,
    education: 'S1',
    institution: 'Universitas Islam Kalimantan',
    status: 'Aktif'
  },
  {
    id: 9,
    name: 'Andi Pratama',
    username: 'andi.pratama',
    email: 'andi.pratama@banjarbarukota.go.id',
    phone: '+62 853 8452 1976',
    avatar: '/images/avatars/9.png',
    nik: '6372011803950009',
    nip: '199305182019011009',
    gender: Gender.MALE,
    birthPlace: 'Martapura',
    birthDate: '1993-05-18',
    position: 'Pengelola Program',
    employeeType: 'internal',
    employmentStartDate: '2019-01-10',
    employmentEndDate: null,
    education: 'S1',
    institution: 'Universitas Lambung Mangkurat',
    status: 'Aktif'
  },
  {
    id: 10,
    name: 'Rina Wulandari',
    username: 'rina.wulandari',
    email: 'rina.wulandari@banjarbarukota.go.id',
    phone: '+62 856 9143 5278',
    avatar: '/images/avatars/10.png',
    nik: '6372015009980010',
    nip: '199608102021022010',
    gender: Gender.FEMALE,
    birthPlace: 'Banjarbaru',
    birthDate: '1996-08-10',
    position: 'Staf Administrasi',
    employeeType: 'internal',
    employmentStartDate: '2021-02-15',
    employmentEndDate: null,
    education: 'D3',
    institution: 'Politeknik Negeri Banjarmasin',
    status: 'Aktif'
  },
  {
    id: 11,
    name: 'Dimas Saputra',
    username: 'dimas.saputra',
    email: 'dimas.saputra@banjarbarukota.go.id',
    phone: '+62 857 2638 9145',
    avatar: '/images/avatars/11.png',
    nik: '6372012511940011',
    nip: '199411252020031011',
    gender: Gender.MALE,
    birthPlace: 'Banjarbaru',
    birthDate: '1994-11-25',
    position: 'Pengelola Sistem Informasi',
    employeeType: 'internal',
    employmentStartDate: '2020-03-10',
    employmentEndDate: null,
    education: 'S1',
    institution: 'Universitas Islam Kalimantan',
    status: 'Aktif'
  },
  {
    id: 12,
    name: 'Laila Putri',
    username: 'laila.putri',
    email: 'laila.putri@banjarbarukota.go.id',
    phone: '+62 858 3927 6154',
    avatar: '/images/avatars/12.png',
    nik: '6372015707090012',
    nip: '199709172024022012',
    gender: Gender.FEMALE,
    birthPlace: 'Banjarmasin',
    birthDate: '1997-09-17',
    position: 'Staf Pelayanan',
    employeeType: 'internal',
    employmentStartDate: '2024-02-12',
    employmentEndDate: null,
    education: 'S1',
    institution: 'Universitas Lambung Mangkurat',
    status: 'Aktif'
  },
  {
    id: 13,
    name: 'Hendra Wijaya',
    username: 'hendra.wijaya',
    email: 'hendra.wijaya@banjarbarukota.go.id',
    phone: '+62 851 4826 7391',
    avatar: '/images/avatars/13.png',
    nik: '6372010312890013',
    nip: '198912032015011013',
    gender: Gender.MALE,
    birthPlace: 'Banjarbaru',
    birthDate: '1989-12-03',
    position: 'Analis Program',
    employeeType: 'internal',
    employmentStartDate: '2015-01-12',
    employmentEndDate: null,
    education: 'S1',
    institution: 'Universitas Lambung Mangkurat',
    status: 'Aktif'
  },
  {
    id: 14,
    name: 'Putri Amelia',
    username: 'putri.amelia',
    email: 'putri.amelia@banjarbarukota.go.id',
    phone: '+62 852 5174 8263',
    avatar: '/images/avatars/14.png',
    nik: '6372015402980014',
    nip: '199802142023032014',
    gender: Gender.FEMALE,
    birthPlace: 'Martapura',
    birthDate: '1998-02-14',
    position: 'Pengelola Administrasi',
    employeeType: 'internal',
    employmentStartDate: '2023-03-15',
    employmentEndDate: null,
    education: 'D3',
    institution: 'Politeknik Negeri Banjarmasin',
    status: 'Aktif'
  },
  {
    id: 15,
    name: 'Yusuf Ramadhan',
    username: 'yusuf.ramadhan',
    email: 'yusuf.ramadhan@banjarbarukota.go.id',
    phone: '+62 853 6291 7485',
    avatar: '/images/avatars/15.png',
    nik: '6372012706920015',
    nip: '199206272018021015',
    gender: Gender.MALE,
    birthPlace: 'Banjarmasin',
    birthDate: '1992-06-27',
    position: 'Pengelola Pelatihan',
    employeeType: 'internal',
    employmentStartDate: '2018-02-15',
    employmentEndDate: null,
    education: 'S1',
    institution: 'Universitas Lambung Mangkurat',
    status: 'Aktif'
  },
  {
    id: 16,
    name: 'Nadia Permata',
    username: 'nadia.permata',
    email: 'nadia.permata@banjarbarukota.go.id',
    phone: '+62 856 7382 9154',
    avatar: '/images/avatars/16.png',
    nik: '6372015110950016',
    nip: '199510112022032016',
    gender: Gender.FEMALE,
    birthPlace: 'Banjarbaru',
    birthDate: '1995-10-11',
    position: 'Staf Perencanaan',
    employeeType: 'internal',
    employmentStartDate: '2022-03-15',
    employmentEndDate: null,
    education: 'S1',
    institution: 'Universitas Islam Kalimantan',
    status: 'Aktif'
  },
  {
    id: 17,
    name: 'Arif Rahman',
    username: 'arif.rahman',
    email: 'arif.rahman@banjarbarukota.go.id',
    phone: '+62 857 8146 2937',
    avatar: '/images/avatars/17.png',
    nik: '6372011908870017',
    nip: '198706192012011017',
    gender: Gender.MALE,
    birthPlace: 'Banjarmasin',
    birthDate: '1987-06-19',
    position: 'Analis Kebijakan',
    employeeType: 'internal',
    employmentStartDate: '2012-01-10',
    employmentEndDate: null,
    education: 'S2',
    institution: 'Universitas Lambung Mangkurat',
    status: 'Aktif'
  },
  {
    id: 18,
    name: 'Intan Maharani',
    username: 'intan.maharani',
    email: 'intan.maharani@banjarbarukota.go.id',
    phone: '+62 858 9263 4175',
    avatar: '/images/avatars/18.png',
    nik: '6372016811970018',
    nip: '199711282024012018',
    gender: Gender.FEMALE,
    birthPlace: 'Banjarbaru',
    birthDate: '1997-11-28',
    position: 'Staf Administrasi',
    employeeType: 'internal',
    employmentStartDate: '2024-01-15',
    employmentEndDate: null,
    education: 'D3',
    institution: 'Politeknik Negeri Banjarmasin',
    status: 'Aktif'
  },
  {
    id: 19,
    name: 'Fikri Akbar',
    username: 'fikri.akbar',
    email: 'fikri.akbar@banjarbarukota.go.id',
    phone: '+62 851 3472 8619',
    avatar: '/images/avatars/19.png',
    nik: '6372011602940019',
    nip: '199402162021011019',
    gender: Gender.MALE,
    birthPlace: 'Banjarbaru',
    birthDate: '1994-02-16',
    position: 'Pengelola Data dan Informasi',
    employeeType: 'internal',
    employmentStartDate: '2021-01-10',
    employmentEndDate: null,
    education: 'S1',
    institution: 'Universitas Islam Kalimantan',
    status: 'Nonaktif'
  },
  {
    id: 20,
    name: 'Ayu Lestari',
    username: 'ayu.lestari',
    email: 'ayu.lestari@banjarbarukota.go.id',
    phone: '+62 852 6385 2197',
    avatar: '/images/avatars/20.png',
    nik: '6372014709960020',
    nip: '199609072023012020',
    gender: Gender.FEMALE,
    birthPlace: 'Pelaihari',
    birthDate: '1996-09-07',
    position: 'Staf Pelayanan',
    employeeType: 'internal',
    employmentStartDate: '2023-01-15',
    employmentEndDate: null,
    education: 'S1',
    institution: 'Universitas Lambung Mangkurat',
    status: 'Aktif'
  },
  {
    id: 21,
    name: 'Rizky Kurniawan',
    username: 'rizky.kurniawan',
    email: 'rizky.kurniawan@example.com',
    phone: '+62 812 3456 7890',
    avatar: '/images/avatars/1.png',
    nik: '6372011104980021',
    nip: null,
    gender: Gender.MALE,
    birthPlace: 'Banjarbaru',
    birthDate: '1998-04-11',
    position: 'Tenaga Administrasi',
    employeeType: 'contract',
    employmentStartDate: '2026-01-01',
    employmentEndDate: '2026-12-31',
    education: 'S1',
    institution: 'Universitas Lambung Mangkurat',
    status: 'Aktif'
  },
  {
    id: 22,
    name: 'Melati Safitri',
    username: 'melati.safitri',
    email: 'melati.safitri@example.com',
    phone: '+62 813 9876 5432',
    avatar: '/images/avatars/2.png',
    nik: '6372015308990022',
    nip: null,
    gender: Gender.FEMALE,
    birthPlace: 'Martapura',
    birthDate: '1999-08-13',
    position: 'Tenaga Pendukung Pelatihan',
    employeeType: 'contract',
    employmentStartDate: '2025-11-01',
    employmentEndDate: '2026-10-31',
    education: 'D3',
    institution: 'Politeknik Negeri Banjarmasin',
    status: 'Aktif'
  },
  {
    id: 23,
    name: 'Doni Saputra',
    username: 'doni.saputra',
    email: 'doni.saputra@example.com',
    phone: '+62 812 5544 3322',
    avatar: '/images/avatars/3.png',
    nik: '6372010910010023',
    nip: null,
    gender: Gender.MALE,
    birthPlace: 'Banjarbaru',
    birthDate: '2001-10-09',
    position: 'Staf Dukungan Teknis',
    employeeType: 'contract',
    employmentStartDate: '2026-06-01',
    employmentEndDate: '2026-12-01',
    education: 'SMK',
    institution: 'SMKN 1 Banjarbaru',
    status: 'Aktif'
  },
  {
    id: 24,
    name: 'Citra Maharani',
    username: 'citra.maharani',
    email: 'citra.maharani@example.com',
    phone: '+62 812 7654 3210',
    avatar: '/images/avatars/4.png',
    nik: '6372016205030024',
    nip: null,
    gender: Gender.FEMALE,
    birthPlace: 'Banjarmasin',
    birthDate: '2003-05-22',
    position: 'Peserta Magang Administrasi',
    employeeType: 'internship',
    employmentStartDate: '2026-10-01',
    employmentEndDate: '2026-12-31',
    education: 'S1',
    institution: 'Universitas Islam Kalimantan',
    status: 'Aktif'
  },
  {
    id: 25,
    name: 'Bagas Pratama',
    username: 'bagas.pratama',
    email: 'bagas.pratama@example.com',
    phone: '+62 813 2468 1357',
    avatar: '/images/avatars/5.png',
    nik: '6372011701020025',
    nip: null,
    gender: Gender.MALE,
    birthPlace: 'Banjarbaru',
    birthDate: '2002-01-17',
    position: 'Peserta Magang Teknologi Informasi',
    employeeType: 'internship',
    employmentStartDate: '2026-09-01',
    employmentEndDate: '2026-11-30',
    education: 'S1',
    institution: 'Universitas Lambung Mangkurat',
    status: 'Aktif'
  },
  {
    id: 26,
    name: 'Nabila Putri',
    username: 'nabila.putri',
    email: 'nabila.putri@example.com',
    phone: '+62 813 7788 9900',
    avatar: '/images/avatars/6.png',
    nik: '6372014912020026',
    nip: null,
    gender: Gender.FEMALE,
    birthPlace: 'Banjarbaru',
    birthDate: '2002-12-09',
    position: 'Peserta Magang Komunikasi',
    employeeType: 'internship',
    employmentStartDate: '2026-08-01',
    employmentEndDate: '2026-10-01',
    education: 'D3',
    institution: 'Politeknik Negeri Banjarmasin',
    status: 'Nonaktif'
  },
  {
    id: 27,
    name: 'Aditya Prakoso',
    username: 'aditya.prakoso',
    email: 'aditya.prakoso@example.com',
    phone: '+62 812 1111 2222',
    avatar: '/images/avatars/7.png',
    nik: '6372012007990027',
    nip: null,
    gender: Gender.MALE,
    birthPlace: 'Martapura',
    birthDate: '1999-07-20',
    position: 'Tenaga Pendukung',
    employeeType: 'contract',
    employmentStartDate: null,
    employmentEndDate: null,
    education: 'S1',
    institution: 'Universitas Lambung Mangkurat',
    status: 'Menunggu Aktivasi'
  },
  {
    id: 28,
    name: 'Salsa Aprilia',
    username: 'salsa.aprilia',
    email: 'salsa.aprilia@example.com',
    phone: '+62 812 3344 5566',
    avatar: '/images/avatars/8.png',
    nik: '6372015504030028',
    nip: null,
    gender: Gender.FEMALE,
    birthPlace: 'Banjarbaru',
    birthDate: '2003-04-15',
    position: 'Peserta Magang',
    employeeType: 'internship',
    employmentStartDate: null,
    employmentEndDate: null,
    education: 'D3',
    institution: 'Politeknik Negeri Banjarmasin',
    status: 'Menunggu Aktivasi'
  }
]

function mapEmployeeType(type: RawEmployeeItem['employeeType']): EmployeeType {
  switch (type) {
    case 'contract':
      return EmployeeType.CONTRACT
    case 'internship':
      return EmployeeType.INTERNSHIP
    default:
      return EmployeeType.INTERNAL
  }
}

function mapUserStatus(status: RawEmployeeItem['status']): {
  status: UserStatus
  employmentStatus: EmployeeStatus
  isActive: boolean
} {
  switch (status) {
    case 'Nonaktif':
      return {
        status: UserStatus.INACTIVE,
        employmentStatus: EmployeeStatus.INACTIVE,
        isActive: false
      }
    case 'Menunggu Aktivasi':
      return {
        status: UserStatus.PENDING,
        employmentStatus: EmployeeStatus.ACTIVE,
        isActive: false
      }
    default:
      return {
        status: UserStatus.ACTIVE,
        employmentStatus: EmployeeStatus.ACTIVE,
        isActive: true
      }
  }
}

export async function seedEmployees(prisma: PrismaClient, actorUserId?: string) {
  const staffRole = await prisma.role.findUnique({ where: { name: 'STAFF' } })

  if (!staffRole) {
    console.warn('⚠️ Role STAFF belum ada, skip seedEmployees')

    return
  }

  const defaultPassword = 'password123'
  const passwordHash = await bcrypt.hash(defaultPassword, 10)

  for (const emp of RAW_EMPLOYEES) {
    const mappedType = mapEmployeeType(emp.employeeType)
    const mappedStatus = mapUserStatus(emp.status)
    const hireDate = emp.employmentStartDate ? new Date(emp.employmentStartDate) : null
    const endDate = emp.employmentEndDate ? new Date(emp.employmentEndDate) : null

    const gender = emp.gender ?? (emp.id % 2 === 0 ? Gender.FEMALE : Gender.MALE)
    const birthPlace = emp.birthPlace ?? 'Kota Banjarbaru'
    const birthDate = emp.birthDate
      ? new Date(emp.birthDate)
      : faker.date.birthdate({ min: 22, max: 45, mode: 'age' })
    const avatarUrl = emp.avatar ?? `/images/avatars/${((emp.id - 1) % 20) + 1}.png`

    const user = await prisma.user.upsert({
      where: { username: emp.username },
      update: {
        fullName: emp.name,
        email: emp.email,
        nip: emp.nip,
        status: mappedStatus.status,
        isActive: mappedStatus.isActive,
        ...(actorUserId ? { updatedById: actorUserId } : {})
      },
      create: {
        username: emp.username,
        email: emp.email,
        nip: emp.nip,
        fullName: emp.name,
        passwordHash,
        status: mappedStatus.status,
        isActive: mappedStatus.isActive,
        ...(actorUserId ? { createdById: actorUserId, updatedById: actorUserId } : {})
      }
    })

    await prisma.profile.upsert({
      where: { userId: user.id },
      update: {
        nik: emp.nik,
        phone: emp.phone,
        gender,
        birthPlace,
        birthDate,
        regencyCode: '6372',
        regencyName: 'Kota Banjarbaru',
        provinceCode: '63',
        provinceName: 'Kalimantan Selatan',
        postalCode: '70711',
        avatarUrl
      },
      create: {
        userId: user.id,
        nik: emp.nik,
        phone: emp.phone,
        gender,
        birthPlace,
        birthDate,
        regencyCode: '6372',
        regencyName: 'Kota Banjarbaru',
        provinceCode: '63',
        provinceName: 'Kalimantan Selatan',
        postalCode: '70711',
        avatarUrl
      }
    })

    const employeeCode = `EMP-${String(emp.id).padStart(4, '0')}`

    await prisma.employee.upsert({
      where: { userId: user.id },
      update: {
        nip: emp.nip,
        fullName: emp.name,
        email: emp.email,
        phone: emp.phone,
        avatarUrl,
        position: emp.position,
        employeeType: mappedType,
        employmentStatus: mappedStatus.employmentStatus,
        isActive: mappedStatus.isActive,
        education: emp.education,
        institution: emp.institution,
        hireDate,
        endDate,
        ...(actorUserId ? { updatedById: actorUserId } : {})
      },
      create: {
        userId: user.id,
        employeeCode,
        nip: emp.nip,
        fullName: emp.name,
        email: emp.email,
        phone: emp.phone,
        avatarUrl,
        position: emp.position,
        employeeType: mappedType,
        employmentStatus: mappedStatus.employmentStatus,
        isActive: mappedStatus.isActive,
        education: emp.education,
        institution: emp.institution,
        hireDate,
        endDate,
        ...(actorUserId ? { createdById: actorUserId, updatedById: actorUserId } : {})
      }
    })

    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId: staffRole.id } },
      update: {},
      create: {
        userId: user.id,
        roleId: staffRole.id,
        ...(actorUserId ? { assignedById: actorUserId, note: 'Seed data pegawai' } : {})
      }
    })
  }

  console.log(`✅ Seeded ${RAW_EMPLOYEES.length} employees`)
}
