import type { PrismaClient } from '@/generated/prisma/client'

export const DEFAULT_PERMISSIONS = [
  { action: 'view', subject: 'admin_dashboard', description: 'Akses panel administrator' },
  { action: 'view', subject: 'trainer_dashboard', description: 'Akses panel instruktur/pelatih' },
  { action: 'view', subject: 'participant_dashboard', description: 'Akses panel peserta' },
  { action: 'view', subject: 'vendor_dashboard', description: 'Akses panel mitra vendor' },
  { action: 'manage', subject: 'users', description: 'Kelola pengguna' },
  { action: 'manage', subject: 'roles', description: 'Kelola peran dan hak akses' },
  { action: 'manage', subject: 'vendors', description: 'Kelola perusahaan mitra vendor' },
  { action: 'manage', subject: 'mous', description: 'Kelola dokumen MoU vendor' },
  { action: 'manage', subject: 'trainings', description: 'Kelola program pelatihan' },
  { action: 'manage', subject: 'attendances', description: 'Kelola kehadiran peserta' },
  { action: 'manage', subject: 'assessments', description: 'Kelola penilaian pelatihan' },
  { action: 'manage', subject: 'certificates', description: 'Kelola sertifikat kelulusan' },
  { action: 'manage', subject: 'cms', description: 'Kelola konten publikasi' },
  { action: 'view', subject: 'reports', description: 'Lihat dan cetak laporan' }
] as const

export async function seedPermissions(prisma: PrismaClient) {
  for (const p of DEFAULT_PERMISSIONS) {
    await prisma.permission.upsert({
      where: { action_subject: { action: p.action, subject: p.subject } },
      update: { description: p.description },
      create: {
        action: p.action,
        subject: p.subject,
        description: p.description
      }
    })
  }

  console.log(`✅ Seeded ${DEFAULT_PERMISSIONS.length} permissions`)
}
