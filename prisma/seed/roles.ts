import { PanelType, type PrismaClient } from '@/generated/prisma/client'

type RoleSeedItem = {
  name: string
  displayName: string
  description: string
  panel: PanelType
  homePath: string
  isSystem: boolean
  permissions: string[]
}

const DEFAULT_ROLES: RoleSeedItem[] = [
  {
    name: 'ADMIN',
    displayName: 'Administrator',
    description: 'System Administrator with full access privileges',
    panel: PanelType.ADMIN,
    homePath: '/admin',
    isSystem: true,
    permissions: [
      'view:admin_dashboard',
      'manage:users',
      'manage:roles',
      'manage:vendors',
      'manage:mous',
      'manage:trainings',
      'manage:attendances',
      'manage:assessments',
      'manage:certificates',
      'manage:cms',
      'view:reports'
    ]
  },
  {
    name: 'STAFF',
    displayName: 'Pegawai / Staff Operasional',
    description: 'Internal Staff responsible for training operations and reporting',
    panel: PanelType.ADMIN,
    homePath: '/staff',
    isSystem: true,
    permissions: [
      'view:admin_dashboard',
      'manage:vendors',
      'manage:mous',
      'manage:trainings',
      'manage:attendances',
      'manage:assessments',
      'manage:certificates',
      'view:reports'
    ]
  },
  {
    name: 'PARTICIPANT',
    displayName: 'Peserta Pelatihan',
    description: 'Registered Training Participant',
    panel: PanelType.PARTICIPANT,
    homePath: '/participant',
    isSystem: true,
    permissions: ['view:participant_dashboard']
  },
  {
    name: 'TRAINER',
    displayName: 'Pelatih / Instruktur',
    description: 'Certified Training Instructor / Facilitator',
    panel: PanelType.TRAINER,
    homePath: '/trainer',
    isSystem: true,
    permissions: ['view:trainer_dashboard', 'manage:attendances', 'manage:assessments']
  },
  {
    name: 'VENDOR',
    displayName: 'Mitra Perusahaan (Vendor)',
    description: 'External Training Partner / Corporate Vendor',
    panel: PanelType.VENDOR,
    homePath: '/vendor',
    isSystem: true,
    permissions: ['view:vendor_dashboard']
  }
]

export async function seedRoles(prisma: PrismaClient) {
  for (const r of DEFAULT_ROLES) {
    const role = await prisma.role.upsert({
      where: { name: r.name },
      update: {
        displayName: r.displayName,
        description: r.description,
        panel: r.panel,
        homePath: r.homePath,
        isSystem: r.isSystem,
        isActive: true
      },
      create: {
        name: r.name,
        displayName: r.displayName,
        description: r.description,
        panel: r.panel,
        homePath: r.homePath,
        isSystem: r.isSystem,
        isActive: true
      }
    })

    for (const permString of r.permissions) {
      const [action, subject] = permString.split(':')
      const permission = await prisma.permission.findUnique({
        where: { action_subject: { action, subject } }
      })

      if (permission) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
          update: {},
          create: { roleId: role.id, permissionId: permission.id }
        })
      }
    }
  }

  console.log(`✅ Seeded ${DEFAULT_ROLES.length} roles`)
}
