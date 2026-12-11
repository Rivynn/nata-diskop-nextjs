import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'

import bcrypt from 'bcryptjs'

import {
  EmployeeDocumentStatus,
  EmployeeStatus,
  EmployeeType,
  Gender,
  PasswordChangeSource,
  UserStatus,
  type PrismaClient
} from '@/generated/prisma/client'
import {
  normalizeEmployeeDocumentType,
  removeEmployeeFileIfLocal,
  saveEmployeeFileToDisk
} from './employee-document.service'

export type EmployeeListItemDTO = {
  id: string
  publicId: string
  userId: string | null
  employeeId: string | null
  name: string
  username: string | null
  email: string | null
  phone: string | null
  avatar: string | null
  nip: string | null
  nik: string | null
  position: string | null
  department: string | null
  workUnit: string | null
  rank: string | null
  grade: string | null
  employeeType: 'internal' | 'contract' | 'internship'
  employmentStartDate: string | null
  employmentEndDate: string | null
  education: string | null
  institution: string | null
  notes: string | null
  status: 'Aktif' | 'Nonaktif' | 'Menunggu Aktivasi'
  createdAt: string
  updatedAt: string
}

export type DocumentMetaPayload = {
  fieldKey: string
  documentType?: string
  title?: string
  description?: string | null
}

export type EmployeeUpsertInput = {
  // Personal
  fullName?: string
  name?: string
  employeeCode?: string | null
  nik?: string | null
  birthPlace?: string | null
  birthDate?: string | Date | null
  gender?: string | null

  // Contact
  phone?: string | null
  address?: string | null

  // Region
  province?: string | null
  regency?: string | null
  district?: string | null
  village?: string | null
  postalCode?: string | null

  // Education
  education?: string | null
  institution?: string | null

  // Keterikatan & Unit Kerja
  department?: string | null
  workUnit?: string | null
  rank?: string | null
  grade?: string | null
  employmentStatus?: string | null
  isActive?: boolean
  notes?: string | null

  // Assignment
  employeeType?: string | null
  position?: string | null
  nip?: string | null
  startDate?: string | Date | null
  endDate?: string | Date | null

  // Account
  username?: string
  email?: string | null
  password?: string
  avatar?: string | null

  // Documents
  removedDocumentIds?: string[]
  documentsMeta?: DocumentMetaPayload[]
}

export class EmployeeServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'EmployeeServiceError'
    this.statusCode = statusCode
  }
}

const AVATAR_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
}

async function resolveAvatarUrl(
  rawAvatar?: string | null
): Promise<string | null | undefined> {
  if (rawAvatar === undefined) return undefined
  if (!rawAvatar) return null

  const trimmed = rawAvatar.trim()
  if (!trimmed) return null

  if (!trimmed.startsWith('data:image/')) {
    return trimmed
  }

  const match = trimmed.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/)
  if (!match) {
    throw new EmployeeServiceError('Format gambar avatar tidak valid.', 400)
  }

  const mimeType = match[1].toLowerCase()
  const base64Data = match[2]
  const ext = AVATAR_MIME_TO_EXT[mimeType]

  if (!ext) {
    throw new EmployeeServiceError(
      'Format foto profil harus JPG, PNG, atau WebP.',
      400
    )
  }

  const buffer = Buffer.from(base64Data, 'base64')
  if (buffer.length > 3 * 1024 * 1024) {
    throw new EmployeeServiceError('Ukuran foto profil maksimal 3 MB.', 400)
  }

  const relDir = path.posix.join('/uploads', 'avatars')
  const absDir = path.join(process.cwd(), 'public', 'uploads', 'avatars')
  await fs.mkdir(absDir, { recursive: true })

  const fileName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`
  await fs.writeFile(path.join(absDir, fileName), buffer)

  return path.posix.join(relDir, fileName)
}

export function mapDbEmployeeTypeToForm(
  val?: EmployeeType | null
): 'internal' | 'contract' | 'internship' {
  if (val === EmployeeType.CONTRACT) return 'contract'
  if (val === EmployeeType.INTERNSHIP) return 'internship'
  return 'internal'
}

export function mapFormEmployeeTypeToDb(val?: string | null): EmployeeType {
  const clean = (val || '').trim().toLowerCase()
  if (clean === 'contract' || clean === 'kontrak') return EmployeeType.CONTRACT
  if (clean === 'internship' || clean === 'magang') return EmployeeType.INTERNSHIP
  return EmployeeType.INTERNAL
}

function mapFormEmploymentStatusToDb(raw?: string | null): EmployeeStatus {
  const clean = (raw || '').trim().toUpperCase()
  if (clean === 'INACTIVE' || clean === 'NONAKTIF') return EmployeeStatus.INACTIVE
  if (clean === 'ON_LEAVE' || clean === 'CUTI') return EmployeeStatus.ON_LEAVE
  if (clean === 'RESIGNED') return EmployeeStatus.RESIGNED
  if (clean === 'RETIRED') return EmployeeStatus.RETIRED
  return EmployeeStatus.ACTIVE
}

function parseGenderOrNull(val?: string | null): Gender | null {
  const clean = (val || '').trim().toUpperCase()
  if (clean === 'MALE' || clean === 'L' || clean === 'LAKI-LAKI') {
    return Gender.MALE
  }
  if (clean === 'FEMALE' || clean === 'P' || clean === 'PEREMPUAN') {
    return Gender.FEMALE
  }
  return null
}

function parseDateOrNull(val?: string | Date | null): Date | null {
  if (!val) return null
  const date = val instanceof Date ? val : new Date(val)
  return Number.isNaN(date.getTime()) ? null : date
}

function mapEmployeeStatus(
  isActive: boolean,
  userStatus?: UserStatus | null
): 'Aktif' | 'Nonaktif' | 'Menunggu Aktivasi' {
  if (
    !isActive ||
    userStatus === UserStatus.INACTIVE ||
    userStatus === UserStatus.SUSPENDED
  ) {
    return 'Nonaktif'
  }
  if (userStatus === UserStatus.PENDING) {
    return 'Menunggu Aktivasi'
  }
  return 'Aktif'
}

const EMPLOYEE_ROLE_NAMES = new Set([
  'PEGAWAI',
  'STAFF',
  'EMPLOYEE',
  'ADMIN_PEGAWAI'
])

function hasEmployeeRole(
  roles?: Array<{ role?: { name?: string | null } | null }>
): boolean {
  if (!roles?.length) return false
  return roles.some(ur => {
    const roleName = (ur.role?.name || '').trim().toUpperCase()
    return (
      EMPLOYEE_ROLE_NAMES.has(roleName) ||
      roleName.includes('PEGAWAI') ||
      roleName.includes('STAFF')
    )
  })
}

export async function listEmployeesService(
  prisma: PrismaClient
): Promise<EmployeeListItemDTO[]> {
  const [employees, roleOnlyUsers] = await Promise.all([
    prisma.employee.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          include: {
            profile: true,
            roles: {
              include: { role: true }
            }
          }
        }
      }
    }),
    prisma.user.findMany({
      where: {
        deletedAt: null,
        employee: null,
        roles: {
          some: {
            role: {
              is: {
                name: {
                  in: [
                    'PEGAWAI',
                    'STAFF',
                    'EMPLOYEE',
                    'pegawai',
                    'staff',
                    'employee'
                  ]
                }
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      include: {
        profile: true,
        roles: {
          include: { role: true }
        }
      }
    })
  ])

  const result: EmployeeListItemDTO[] = []
  const seenUserIds = new Set<string>()
  const seenEmployeeIds = new Set<string>()

  // 1. Masukkan data dari tabel Employee (sudah join User + Profile)
  for (const emp of employees) {
    seenEmployeeIds.add(emp.id)
    if (emp.userId) seenUserIds.add(emp.userId)

    const user = emp.user
    const profile = user?.profile

    const startDate = emp.hireDate
    const endDate = emp.endDate
    const effectiveActive = user
      ? Boolean(emp.isActive && user.isActive)
      : Boolean(emp.isActive)

    result.push({
      id: emp.id,
      publicId: emp.publicId,
      userId: emp.userId,
      employeeId: emp.employeeCode,
      name: emp.fullName || user?.fullName || `Pegawai #${emp.id}`,
      username: user?.username ?? null,
      email: emp.email ?? user?.email ?? null,
      phone: emp.phone ?? profile?.phone ?? null,
      avatar: emp.avatarUrl ?? profile?.avatarUrl ?? null,
      nip: emp.nip ?? user?.nip ?? null,
      nik: profile?.nik ?? null,
      position: emp.position ?? null,
      department: emp.department ?? null,
      workUnit: emp.workUnit ?? null,
      rank: emp.rank ?? null,
      grade: emp.grade ?? null,
      employeeType: mapDbEmployeeTypeToForm(emp.employeeType),
      employmentStartDate: startDate ? startDate.toISOString().slice(0, 10) : null,
      employmentEndDate: endDate ? endDate.toISOString().slice(0, 10) : null,
      education: emp.education ?? null,
      institution: emp.institution ?? null,
      notes: emp.notes ?? null,
      status: mapEmployeeStatus(effectiveActive, user?.status),
      createdAt: emp.createdAt.toISOString(),
      updatedAt: emp.updatedAt.toISOString()
    })
  }

  // 2. Masukkan User yang punya role pegawai tapi belum punya record di tabel Employee
  for (const user of roleOnlyUsers) {
    if (seenUserIds.has(user.id)) continue
    if (!hasEmployeeRole(user.roles)) continue

    seenUserIds.add(user.id)

    const profile = user.profile

    result.push({
      id: user.id,
      publicId: user.publicId,
      userId: user.id,
      employeeId: null,
      name: user.fullName || `Pegawai #${user.id}`,
      username: user.username ?? null,
      email: user.email ?? null,
      phone: profile?.phone ?? null,
      avatar: profile?.avatarUrl ?? null,
      nip: user.nip ?? null,
      nik: profile?.nik ?? null,
      position: null,
      department: null,
      workUnit: null,
      rank: null,
      grade: null,
      employeeType: 'internal',
      employmentStartDate: null,
      employmentEndDate: null,
      education: null,
      institution: null,
      notes: null,
      status: mapEmployeeStatus(Boolean(user.isActive), user.status),
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString()
    })
  }

  result.sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  return result
}

async function findEmployeeByIdOrPublicId(
  prisma: PrismaClient,
  idOrPublicId: string
) {
  const clean = idOrPublicId.trim()
  if (!clean) return null

  const byEmployee = await prisma.employee.findFirst({
    where: {
      deletedAt: null,
      OR: [{ id: clean }, { publicId: clean }, { userId: clean }]
    },
    include: {
      user: {
        include: {
          profile: true
        }
      },
      documents: {
        orderBy: { createdAt: 'desc' }
      }
    }
  })

  if (byEmployee) {
    return {
      ...byEmployee,
      hasEmployeeRow: true
    }
  }

  // Fallback jika ID yang dikirim adalah user.id yang belum punya record di tabel employees
  const user = await prisma.user.findFirst({
    where: {
      id: clean,
      deletedAt: null
    },
    include: {
      profile: true,
      employee: {
        include: {
          documents: {
            orderBy: { createdAt: 'desc' }
          }
        }
      }
    }
  })

  if (!user) return null

  if (user.employee && !user.employee.deletedAt) {
    return {
      ...user.employee,
      hasEmployeeRow: true,
      user
    }
  }

  return {
    id: user.id,
    publicId: user.publicId,
    userId: user.id,
    employeeCode: null,
    nip: user.nip ?? null,
    fullName: user.fullName,
    email: user.email ?? null,
    phone: user.profile?.phone ?? null,
    gender: parseGenderOrNull(user.profile?.gender),
    birthPlace: user.profile?.birthPlace ?? null,
    birthDate: user.profile?.birthDate ?? null,
    address: user.profile?.address ?? null,
    avatarUrl: user.profile?.avatarUrl ?? null,
    department: null,
    workUnit: null,
    rank: null,
    grade: null,
    position: null,
    employeeType: EmployeeType.INTERNAL,
    employmentStatus: user.isActive
      ? EmployeeStatus.ACTIVE
      : EmployeeStatus.INACTIVE,
    isActive: user.isActive,
    hireDate: null,
    endDate: null,
    education: null,
    institution: null,
    notes: null,
    documents: [],
    createdById: null,
    updatedById: null,
    deletedAt: null,
    deletedById: null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    hasEmployeeRow: false,
    user
  }
}

export async function getEmployeeDetailService(
  prisma: PrismaClient,
  idOrPublicId: string
) {
  const emp = await findEmployeeByIdOrPublicId(prisma, idOrPublicId)
  if (!emp) {
    throw new EmployeeServiceError('Data pegawai tidak ditemukan.', 404)
  }

  const profile = emp.user?.profile

  return {
    id: emp.id,
    publicId: emp.publicId,
    userId: emp.userId,
    employeeCode: emp.employeeCode ?? '',
    fullName: emp.fullName || emp.user?.fullName || '',
    username: emp.user?.username ?? '',
    email: emp.email ?? emp.user?.email ?? '',
    nip: emp.nip ?? emp.user?.nip ?? '',
    nik: profile?.nik ?? '',
    birthPlace: emp.birthPlace ?? profile?.birthPlace ?? '',
    birthDate: emp.birthDate ?? profile?.birthDate ?? null,
    gender: emp.gender ?? profile?.gender ?? '',
    phone: emp.phone ?? profile?.phone ?? '',
    address: emp.address ?? profile?.address ?? '',
    province: profile?.provinceCode ?? '',
    regency: profile?.regencyCode ?? '',
    district: profile?.districtCode ?? '',
    village: profile?.villageCode ?? '',
    postalCode: profile?.postalCode ?? '',
    avatarUrl: emp.avatarUrl ?? profile?.avatarUrl ?? null,
    education: emp.education ?? '',
    institution: emp.institution ?? '',
    department: emp.department ?? '',
    workUnit: emp.workUnit ?? '',
    rank: emp.rank ?? '',
    grade: emp.grade ?? '',
    position: emp.position ?? '',
    employeeType: mapDbEmployeeTypeToForm(emp.employeeType),
    employmentStatus: emp.employmentStatus ?? EmployeeStatus.ACTIVE,
    isActive: Boolean(emp.isActive),
    startDate: emp.hireDate ?? null,
    endDate: emp.endDate ?? null,
    notes: emp.notes ?? '',
    documents: emp.documents ?? []
  }
}

export async function getEmployeeViewRecordService(
  prisma: PrismaClient,
  idOrPublicId: string
) {
  const emp = await findEmployeeByIdOrPublicId(prisma, idOrPublicId)
  if (!emp) return null

  const profile = emp.user?.profile
  const rawGender = String(emp.gender ?? profile?.gender ?? '').trim().toUpperCase()
  const mappedGender: 'Laki-laki' | 'Perempuan' | null =
    rawGender === 'MALE' || rawGender === 'L' || rawGender === 'LAKI-LAKI'
      ? 'Laki-laki'
      : rawGender === 'FEMALE' || rawGender === 'P' || rawGender === 'PEREMPUAN'
        ? 'Perempuan'
        : null

  const rawMarital = String(profile?.maritalStatus ?? '').trim().toUpperCase()
  const mappedMarital: 'Belum Menikah' | 'Menikah' | 'Cerai' | null =
    rawMarital.includes('BELUM') || rawMarital === 'SINGLE'
      ? 'Belum Menikah'
      : rawMarital.includes('CERAI') || rawMarital === 'DIVORCED' || rawMarital === 'WIDOWED'
        ? 'Cerai'
        : rawMarital.includes('MENIKAH') || rawMarital === 'MARRIED'
          ? 'Menikah'
          : null

  return {
    id: emp.id,
    employeeId: emp.employeeCode ?? emp.id,
    username: emp.user?.username ?? null,
    name: emp.fullName || emp.user?.fullName || null,
    avatar: emp.avatarUrl ?? profile?.avatarUrl ?? null,
    nip: emp.nip ?? emp.user?.nip ?? null,
    nik: profile?.nik ?? null,
    position: emp.position ?? null,
    employeeType: mapDbEmployeeTypeToForm(emp.employeeType),
    status: mapEmployeeStatus(Boolean(emp.isActive), emp.user?.status ?? null),
    employmentStartDate: emp.hireDate ? emp.hireDate.toISOString() : null,
    employmentEndDate: emp.endDate ? emp.endDate.toISOString() : null,
    birthPlace: emp.birthPlace ?? profile?.birthPlace ?? null,
    birthDate: emp.birthDate
      ? emp.birthDate.toISOString()
      : profile?.birthDate
        ? profile.birthDate.toISOString()
        : null,
    gender: mappedGender,
    religion: profile?.religion ?? null,
    maritalStatus: mappedMarital,
    nationality: profile?.nationality ?? 'Indonesia',
    email: emp.email ?? emp.user?.email ?? null,
    phone: emp.phone ?? profile?.phone ?? null,
    address: emp.address ?? profile?.address ?? null,
    village: profile?.villageName ?? null,
    district: profile?.districtName ?? null,
    city: profile?.regencyName ?? null,
    province: profile?.provinceName ?? null,
    postalCode: profile?.postalCode ?? null,
    education: emp.education ?? null,
    institution: emp.institution ?? null,
    graduationYear: null,
    fieldOfStudy: null,
    employeeNumber: emp.employeeCode ?? null,
    departmentId: null,
    departmentName: emp.department ?? emp.workUnit ?? null,
    supervisorId: null,
    supervisorName: null,
    notes: emp.notes ?? null,
    emailVerifiedAt: null,
    lastLoginAt: emp.user?.lastLoginAt ? emp.user.lastLoginAt.toISOString() : null,
    passwordChangedAt: emp.user?.passwordChangedAt
      ? emp.user.passwordChangedAt.toISOString()
      : null,
    createdAt: emp.createdAt ? emp.createdAt.toISOString() : null,
    updatedAt: emp.updatedAt ? emp.updatedAt.toISOString() : null
  }
}

export async function createEmployeeService(
  prisma: PrismaClient,
  input: EmployeeUpsertInput,
  files?: Map<string, File>,
  actorUserId?: string | null
) {
  const fullName = String(input.fullName || input.name || '').trim()
  const username = String(input.username || '').trim()
  const email = input.email ? String(input.email).trim() : null
  const password = String(input.password || '')
  const employeeCode = input.employeeCode
    ? String(input.employeeCode).trim()
    : null
  const nip = input.nip ? String(input.nip).trim() : null
  const nik = input.nik ? String(input.nik).trim() : null

  if (!fullName || fullName.length < 3) {
    throw new EmployeeServiceError('Nama lengkap minimal 3 karakter.', 400)
  }

  if (!username) {
    throw new EmployeeServiceError('Username wajib diisi.', 400)
  }

  if (!password || password.length < 8) {
    throw new EmployeeServiceError('Kata sandi minimal 8 karakter.', 400)
  }

  const hireDate = parseDateOrNull(input.startDate)
  if (!hireDate) {
    throw new EmployeeServiceError('Tanggal mulai penugasan wajib diisi.', 400)
  }

  const endDate = parseDateOrNull(input.endDate)
  const employeeType = mapFormEmployeeTypeToDb(input.employeeType)

  if (
    (employeeType === EmployeeType.CONTRACT ||
      employeeType === EmployeeType.INTERNSHIP) &&
    !endDate
  ) {
    throw new EmployeeServiceError(
      'Tanggal berakhir wajib diisi untuk pegawai kontrak atau magang.',
      400
    )
  }

  if (endDate && endDate < hireDate) {
    throw new EmployeeServiceError(
      'Tanggal berakhir tidak boleh sebelum tanggal mulai.',
      400
    )
  }

  const existingUser = await prisma.user.findFirst({
    where: {
      deletedAt: null,
      OR: [
        { username },
        ...(email ? [{ email }] : []),
        ...(nip ? [{ nip }] : [])
      ]
    }
  })

  if (existingUser) {
    throw new EmployeeServiceError(
      'Username, email, atau NIP sudah terdaftar.',
      409
    )
  }

  if (nik) {
    const existingNik = await prisma.profile.findFirst({
      where: { nik },
      select: { id: true }
    })

    if (existingNik) {
      throw new EmployeeServiceError('NIK sudah terdaftar pada akun lain.', 409)
    }
  }

  if (employeeCode) {
    const existingCode = await prisma.employee.findFirst({
      where: { employeeCode, deletedAt: null }
    })
    if (existingCode) {
      throw new EmployeeServiceError('Kode pegawai sudah digunakan.', 409)
    }
  }

  const uploadedDocs: Array<{
    documentType: ReturnType<typeof normalizeEmployeeDocumentType>
    title: string
    description: string | null
    fileUrl: string
    fileName: string
    fileSize: number
    mimeType: string
  }> = []

  if (files && files.size > 0) {
    const metaList = Array.isArray(input.documentsMeta)
      ? input.documentsMeta
      : []

    for (const [fieldKey, file] of files.entries()) {
      const meta = metaList.find(m => m.fieldKey === fieldKey)
      const saved = await saveEmployeeFileToDisk(file, 'employee-documents')
      uploadedDocs.push({
        documentType: normalizeEmployeeDocumentType(
          meta?.documentType || fieldKey
        ),
        title: (meta?.title || '').trim() || file.name,
        description: meta?.description?.trim() || null,
        ...saved
      })
    }
  }

  const resolvedAvatarUrl = await resolveAvatarUrl(input.avatar)
  const passwordHash = await bcrypt.hash(password, 10)
  const isActive =
    typeof input.isActive === 'boolean' ? input.isActive : true
  const employmentStatus = mapFormEmploymentStatusToDb(input.employmentStatus)
  const parsedGender = parseGenderOrNull(input.gender)
  const parsedBirthDate = parseDateOrNull(input.birthDate)

  return prisma.$transaction(async tx => {
    const staffRole = await tx.role.findFirst({
      where: {
        name: { in: ['STAFF', 'PEGAWAI', 'staff', 'pegawai'] }
      }
    })

    const user = await tx.user.create({
      data: {
        publicId: crypto.randomUUID(),
        fullName,
        username,
        email,
        nip,
        passwordHash,
        status: isActive ? UserStatus.ACTIVE : UserStatus.INACTIVE,
        isActive,
        createdById: actorUserId || null,
        updatedById: actorUserId || null,
        ...(staffRole
          ? {
            roles: {
              create: {
                roleId: staffRole.id
              }
            }
          }
          : {}),
        profile: {
          create: {
            nik,
            birthPlace: input.birthPlace || null,
            birthDate: parsedBirthDate,
            gender: parsedGender,
            phone: input.phone || null,
            address: input.address || null,
            provinceCode: input.province || null,
            regencyCode: input.regency || null,
            districtCode: input.district || null,
            villageCode: input.village || null,
            postalCode: input.postalCode || null,
            avatarUrl: resolvedAvatarUrl ?? null
          }
        }
      }
    })

    return tx.employee.create({
      data: {
        publicId: crypto.randomUUID(),
        userId: user.id,
        employeeCode,
        nip,
        fullName,
        email,
        phone: input.phone || null,
        gender: parsedGender,
        birthPlace: input.birthPlace || null,
        birthDate: parsedBirthDate,
        address: input.address || null,
        avatarUrl: resolvedAvatarUrl ?? null,
        department: input.department || null,
        workUnit: input.workUnit || null,
        rank: input.rank || null,
        grade: input.grade || null,
        position: input.position || null,
        employeeType,
        employmentStatus,
        isActive,
        hireDate,
        endDate,
        education: input.education || null,
        institution: input.institution || null,
        notes: input.notes || null,
        createdById: actorUserId || null,
        updatedById: actorUserId || null,
        ...(uploadedDocs.length > 0
          ? {
            documents: {
              create: uploadedDocs.map(doc => ({
                documentType: doc.documentType,
                title: doc.title,
                description: doc.description,
                fileUrl: doc.fileUrl,
                fileName: doc.fileName,
                fileSize: doc.fileSize,
                mimeType: doc.mimeType,
                status: EmployeeDocumentStatus.NEW,
                uploadedById: actorUserId || null
              }))
            }
          }
          : {})
      },
      include: {
        user: {
          include: { profile: true }
        },
        documents: true
      }
    })
  })
}

export async function updateEmployeeService(
  prisma: PrismaClient,
  idOrPublicId: string,
  input: EmployeeUpsertInput,
  files?: Map<string, File>,
  actorUserId?: string | null
) {
  const existing = await findEmployeeByIdOrPublicId(prisma, idOrPublicId)
  if (!existing) {
    throw new EmployeeServiceError('Data pegawai tidak ditemukan.', 404)
  }

  const fullName = String(
    input.fullName || input.name || existing.fullName || ''
  ).trim()
  const username = String(
    input.username || existing.user?.username || ''
  ).trim()
  const email =
    input.email !== undefined
      ? input.email
        ? String(input.email).trim()
        : null
      : (existing.email ?? existing.user?.email ?? null)
  const password = input.password ? String(input.password) : ''
  const employeeCode =
    input.employeeCode !== undefined
      ? input.employeeCode
        ? String(input.employeeCode).trim()
        : null
      : (existing.employeeCode ?? null)
  const nip =
    input.nip !== undefined
      ? input.nip
        ? String(input.nip).trim()
        : null
      : (existing.nip ?? existing.user?.nip ?? null)
  const nik =
    input.nik !== undefined
      ? input.nik
        ? String(input.nik).trim()
        : null
      : (existing.user?.profile?.nik ?? null)

  if (!fullName || fullName.length < 3) {
    throw new EmployeeServiceError('Nama lengkap minimal 3 karakter.', 400)
  }

  if (password && password.length < 8) {
    throw new EmployeeServiceError(
      'Kata sandi baru minimal 8 karakter.',
      400
    )
  }

  if (existing.userId && username) {
    const conflictUser = await prisma.user.findFirst({
      where: {
        id: { not: existing.userId },
        deletedAt: null,
        OR: [
          { username },
          ...(email ? [{ email }] : []),
          ...(nip ? [{ nip }] : [])
        ]
      }
    })

    if (conflictUser) {
      throw new EmployeeServiceError(
        'Username, email, atau NIP sudah digunakan akun lain.',
        409
      )
    }
  }

  if (nik) {
    const existingNik = await prisma.profile.findFirst({
      where: {
        nik,
        ...(existing.userId ? { userId: { not: existing.userId } } : {})
      },
      select: { id: true }
    })

    if (existingNik) {
      throw new EmployeeServiceError('NIK sudah terdaftar pada akun lain.', 409)
    }
  }

  const removedIds = Array.isArray(input.removedDocumentIds)
    ? input.removedDocumentIds
    : []
  const existingDocs = Array.isArray(existing.documents) ? existing.documents : []
  const docsToDelete = existingDocs.filter(d => removedIds.includes(d.id))

  const uploadedDocs: Array<{
    documentType: ReturnType<typeof normalizeEmployeeDocumentType>
    title: string
    description: string | null
    fileUrl: string
    fileName: string
    fileSize: number
    mimeType: string
  }> = []

  if (files && files.size > 0) {
    const metaList = Array.isArray(input.documentsMeta)
      ? input.documentsMeta
      : []

    for (const [fieldKey, file] of files.entries()) {
      const meta = metaList.find(m => m.fieldKey === fieldKey)
      const saved = await saveEmployeeFileToDisk(file, 'employee-documents')
      uploadedDocs.push({
        documentType: normalizeEmployeeDocumentType(
          meta?.documentType || fieldKey
        ),
        title: (meta?.title || '').trim() || file.name,
        description: meta?.description?.trim() || null,
        ...saved
      })
    }
  }

  const oldAvatarUrl =
    existing.avatarUrl ?? existing.user?.profile?.avatarUrl ?? null
  const resolvedAvatarUrl = await resolveAvatarUrl(input.avatar)
  const passwordHash = password ? await bcrypt.hash(password, 10) : undefined
  const isActive =
    typeof input.isActive === 'boolean'
      ? input.isActive
      : Boolean(existing.isActive)
  const employmentStatus = input.employmentStatus
    ? mapFormEmploymentStatusToDb(input.employmentStatus)
    : existing.employmentStatus
  const employeeType = input.employeeType
    ? mapFormEmployeeTypeToDb(input.employeeType)
    : existing.employeeType
  const hireDate =
    input.startDate !== undefined
      ? parseDateOrNull(input.startDate)
      : existing.hireDate
  const endDate =
    input.endDate !== undefined ? parseDateOrNull(input.endDate) : existing.endDate

  const parsedGender =
    input.gender !== undefined ? parseGenderOrNull(input.gender) : existing.gender
  const parsedBirthDate =
    input.birthDate !== undefined
      ? parseDateOrNull(input.birthDate)
      : existing.birthDate

  if (hireDate && endDate && endDate < hireDate) {
    throw new EmployeeServiceError(
      'Tanggal berakhir tidak boleh sebelum tanggal mulai.',
      400
    )
  }

  const updated = await prisma.$transaction(async tx => {
    if (existing.userId) {
      await tx.user.update({
        where: { id: existing.userId },
        data: {
          fullName,
          ...(username ? { username } : {}),
          email,
          nip,
          isActive,
          status: isActive ? UserStatus.ACTIVE : UserStatus.INACTIVE,
          updatedById: actorUserId || null,
          ...(passwordHash
            ? {
              passwordHash,
              passwordChangedAt: new Date()
            }
            : {}),
          profile: {
            upsert: {
              create: {
                nik,
                birthPlace: input.birthPlace || null,
                birthDate: parseDateOrNull(input.birthDate),
                gender: parseGenderOrNull(input.gender),
                phone: input.phone || null,
                address: input.address || null,
                provinceCode: input.province || null,
                regencyCode: input.regency || null,
                districtCode: input.district || null,
                villageCode: input.village || null,
                postalCode: input.postalCode || null,
                avatarUrl: resolvedAvatarUrl ?? null
              },
              update: {
                nik,
                ...(input.birthPlace !== undefined
                  ? { birthPlace: input.birthPlace || null }
                  : {}),
                ...(input.birthDate !== undefined
                  ? { birthDate: parseDateOrNull(input.birthDate) }
                  : {}),
                ...(input.gender !== undefined
                  ? { gender: parseGenderOrNull(input.gender) }
                  : {}),
                ...(input.phone !== undefined
                  ? { phone: input.phone || null }
                  : {}),
                ...(input.address !== undefined
                  ? { address: input.address || null }
                  : {}),
                ...(input.province !== undefined
                  ? { provinceCode: input.province || null }
                  : {}),
                ...(input.regency !== undefined
                  ? { regencyCode: input.regency || null }
                  : {}),
                ...(input.district !== undefined
                  ? { districtCode: input.district || null }
                  : {}),
                ...(input.village !== undefined
                  ? { villageCode: input.village || null }
                  : {}),
                ...(input.postalCode !== undefined
                  ? { postalCode: input.postalCode || null }
                  : {}),
                ...(resolvedAvatarUrl !== undefined
                  ? { avatarUrl: resolvedAvatarUrl }
                  : {})
              }
            }
          }
        }
      })
    }

    if (existing.hasEmployeeRow) {
      if (removedIds.length > 0) {
        await tx.employeeDocument.deleteMany({
          where: {
            employeeId: existing.id,
            id: { in: removedIds }
          }
        })
      }

      return tx.employee.update({
        where: { id: existing.id },
        data: {
          employeeCode,
          nip,
          fullName,
          email,
          phone: input.phone !== undefined ? input.phone || null : existing.phone,
          gender: parsedGender,
          birthPlace:
            input.birthPlace !== undefined
              ? input.birthPlace || null
              : existing.birthPlace,
          birthDate: parsedBirthDate,
          address:
            input.address !== undefined
              ? input.address || null
              : existing.address,
          avatarUrl:
            resolvedAvatarUrl !== undefined
              ? resolvedAvatarUrl
              : existing.avatarUrl,
          department:
            input.department !== undefined
              ? input.department || null
              : existing.department,
          workUnit:
            input.workUnit !== undefined
              ? input.workUnit || null
              : existing.workUnit,
          rank: input.rank !== undefined ? input.rank || null : existing.rank,
          grade:
            input.grade !== undefined ? input.grade || null : existing.grade,
          position:
            input.position !== undefined
              ? input.position || null
              : existing.position,
          employeeType,
          employmentStatus,
          isActive,
          hireDate,
          endDate,
          ...(input.education !== undefined
            ? { education: input.education || null }
            : {}),
          ...(input.institution !== undefined
            ? { institution: input.institution || null }
            : {}),
          ...(input.notes !== undefined
            ? { notes: input.notes || null }
            : {}),
          updatedById: actorUserId || null,
          ...(uploadedDocs.length > 0
            ? {
              documents: {
                create: uploadedDocs.map(doc => ({
                  documentType: doc.documentType,
                  title: doc.title,
                  description: doc.description,
                  fileUrl: doc.fileUrl,
                  fileName: doc.fileName,
                  fileSize: doc.fileSize,
                  mimeType: doc.mimeType,
                  status: EmployeeDocumentStatus.NEW,
                  uploadedById: actorUserId || null
                }))
              }
            }
            : {})
        },
        include: {
          user: { include: { profile: true } },
          documents: { orderBy: { createdAt: 'desc' } }
        }
      })
    }

    // Jika sebelumnya belum punya baris di tabel Employee, buatkan sekarang
    return tx.employee.create({
      data: {
        publicId: crypto.randomUUID(),
        userId: existing.userId,
        employeeCode,
        nip,
        fullName,
        email,
        phone: input.phone || null,
        gender: parsedGender,
        birthPlace: input.birthPlace || null,
        birthDate: parsedBirthDate,
        address: input.address || null,
        avatarUrl: resolvedAvatarUrl ?? null,
        department: input.department || null,
        workUnit: input.workUnit || null,
        rank: input.rank || null,
        grade: input.grade || null,
        position: input.position || null,
        employeeType,
        employmentStatus,
        isActive,
        hireDate,
        endDate,
        education: input.education || null,
        institution: input.institution || null,
        notes: input.notes || null,
        createdById: actorUserId || null,
        updatedById: actorUserId || null,
        ...(uploadedDocs.length > 0
          ? {
            documents: {
              create: uploadedDocs.map(doc => ({
                documentType: doc.documentType,
                title: doc.title,
                description: doc.description,
                fileUrl: doc.fileUrl,
                fileName: doc.fileName,
                fileSize: doc.fileSize,
                mimeType: doc.mimeType,
                status: EmployeeDocumentStatus.NEW,
                uploadedById: actorUserId || null
              }))
            }
          }
          : {})
      },
      include: {
        user: { include: { profile: true } },
        documents: { orderBy: { createdAt: 'desc' } }
      }
    })
  })

  await Promise.all(
    docsToDelete.map(doc => removeEmployeeFileIfLocal(doc.fileUrl))
  )

  if (
    resolvedAvatarUrl !== undefined &&
    oldAvatarUrl &&
    oldAvatarUrl !== resolvedAvatarUrl &&
    oldAvatarUrl.startsWith('/uploads/avatars/')
  ) {
    await removeEmployeeFileIfLocal(oldAvatarUrl)
  }

  return updated
}

export async function updateEmployeeStatusService(
  prisma: PrismaClient,
  idOrPublicId: string,
  input: { isActive?: boolean; status?: string },
  actorUserId?: string | null
) {
  const employee = await findEmployeeByIdOrPublicId(prisma, idOrPublicId)
  if (!employee) {
    throw new EmployeeServiceError('Data pegawai tidak ditemukan.', 404)
  }

  let nextActive: boolean
  let nextUserStatus: UserStatus
  let nextEmploymentStatus: EmployeeStatus

  const rawStatus = (input.status || '').trim().toUpperCase()
  if (rawStatus === 'ACTIVE' || rawStatus === 'AKTIF') {
    nextActive = true
    nextUserStatus = UserStatus.ACTIVE
    nextEmploymentStatus = EmployeeStatus.ACTIVE
  } else if (rawStatus === 'INACTIVE' || rawStatus === 'NONAKTIF') {
    nextActive = false
    nextUserStatus = UserStatus.INACTIVE
    nextEmploymentStatus = EmployeeStatus.INACTIVE
  } else if (rawStatus === 'PENDING' || rawStatus === 'MENUNGGU AKTIVASI') {
    nextActive = true
    nextUserStatus = UserStatus.PENDING
    nextEmploymentStatus = EmployeeStatus.ACTIVE
  } else if (typeof input.isActive === 'boolean') {
    nextActive = input.isActive
    nextUserStatus = input.isActive ? UserStatus.ACTIVE : UserStatus.INACTIVE
    nextEmploymentStatus = input.isActive
      ? EmployeeStatus.ACTIVE
      : EmployeeStatus.INACTIVE
  } else {
    nextActive = !employee.isActive
    nextUserStatus = nextActive ? UserStatus.ACTIVE : UserStatus.INACTIVE
    nextEmploymentStatus = nextActive
      ? EmployeeStatus.ACTIVE
      : EmployeeStatus.INACTIVE
  }

  const hasEmployeeRow = Boolean(employee.hasEmployeeRow)

  await prisma.$transaction(async tx => {
    if (hasEmployeeRow) {
      await tx.employee.update({
        where: { id: employee.id },
        data: {
          isActive: nextActive,
          employmentStatus: nextEmploymentStatus,
          updatedById: actorUserId || null
        }
      })
    }

    if (employee.userId) {
      await tx.user.update({
        where: { id: employee.userId },
        data: {
          isActive: nextActive,
          status: nextUserStatus,
          updatedById: actorUserId || null
        }
      })
    }
  })

  return {
    id: employee.id,
    status: mapEmployeeStatus(nextActive, nextUserStatus)
  }
}

export async function resetEmployeePasswordService(
  prisma: PrismaClient,
  idOrPublicId: string,
  actorUserId?: string | null,
  actorName?: string | null
) {
  const employee = await findEmployeeByIdOrPublicId(prisma, idOrPublicId)
  if (!employee) {
    throw new EmployeeServiceError('Data pegawai tidak ditemukan.', 404)
  }
  if (!employee.userId || !employee.user) {
    throw new EmployeeServiceError(
      'Pegawai belum memiliki akun pengguna terkait.',
      400
    )
  }

  const tempPassword = `Pgw#${crypto.randomBytes(4).toString('hex')}1`
  const passwordHash = await bcrypt.hash(tempPassword, 10)

  await prisma.$transaction(async tx => {
    await tx.user.update({
      where: { id: employee.userId! },
      data: {
        passwordHash,
        passwordChangedAt: new Date(),
        updatedById: actorUserId || null
      }
    })

    await tx.passwordHistory.create({
      data: {
        userId: employee.userId!,
        changedById: actorUserId || null,
        changedByName: actorName || 'Administrator',
        source: PasswordChangeSource.ADMIN_RESET,
        note: 'Reset kata sandi oleh administrator dari daftar pegawai'
      }
    })
  })

  return {
    temporaryPassword: tempPassword
  }
}

export async function deleteEmployeeService(
  prisma: PrismaClient,
  idOrPublicId: string,
  actorUserId?: string | null
) {
  const employee = await findEmployeeByIdOrPublicId(prisma, idOrPublicId)
  if (!employee) {
    throw new EmployeeServiceError('Data pegawai tidak ditemukan.', 404)
  }

  const hasEmployeeRow = Boolean(employee.hasEmployeeRow)
  const now = new Date()

  await prisma.$transaction(async tx => {
    if (hasEmployeeRow) {
      await tx.employee.update({
        where: { id: employee.id },
        data: {
          isActive: false,
          employmentStatus: EmployeeStatus.INACTIVE,
          deletedAt: now,
          deletedById: actorUserId || null,
          updatedById: actorUserId || null
        }
      })
    }

    if (employee.userId) {
      await tx.user.update({
        where: { id: employee.userId },
        data: {
          isActive: false,
          status: UserStatus.INACTIVE,
          deletedAt: now,
          deletedById: actorUserId || null,
          updatedById: actorUserId || null
        }
      })
    }
  })

  return { id: employee.id }
}
