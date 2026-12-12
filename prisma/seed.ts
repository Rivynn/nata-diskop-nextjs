import { PrismaClient } from '@/generated/prisma/client'
import { seedPermissions } from './seed/permissions'
import { seedRoles } from './seed/roles'
import { seedUsers } from './seed/users'
import { seedEmployees } from './seed/employees'
import { seedParticipants } from './seed/participants'
import { seedVendors } from './seed/vendors'
import { seedSystemDefaults } from './seed/system'
import { seedExpertises } from './seed/expertises'
import { seedTrainings } from './seed/trainings'
import { seedTrainingEnrollments } from './seed/training-enrollments'
import { seedSessionAttendances } from './seed/session-attendances'
import { seedTrainingParticipants } from './seed/training-participants'
import { seedInstructors } from './seed/instructors'
import { seedLandingPageConfig } from './seed/landing-page'
import { seedCategories } from './seed/categories'
import { seedMaterials } from './seed/materials'
import { seedCertificates } from './seed/certificates'
import { seedAssessments } from './seed/assessment'
import { seedPostTraining } from './seed/post-training'
import { seedInstructorDiskopData } from './seed/seed-instructor-diskop'
import { seedParticipantDiskopData } from './seed/seed-participant'
import { seedVendorDiskopData } from './seed/seed-vendor'
import { seedAssignmentsDemo } from './seed/seed-assignments-demo'
import { seedQuizzesDemo } from './seed/seed-quizzes-demo'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting modular seeding...')

  await seedPermissions(prisma)
  await seedRoles(prisma)

  const { adminUserId } = await seedUsers(prisma)
  const { primaryVendorId } = await seedVendors(prisma, adminUserId)

  await seedInstructorDiskopData(prisma)
  await seedParticipantDiskopData(prisma)
  await seedVendorDiskopData(prisma)

  // Hubungkan akun vendor default ke perusahaan vendor default
  const vendorUser = await prisma.user.findUnique({ where: { email: 'vendor@nata.com' } })

  if (vendorUser) {
    await prisma.vendorProfile.upsert({
      where: { userId: vendorUser.id },
      update: { vendorId: primaryVendorId, position: 'Direktur Operasional', isPrimaryPic: true },
      create: {
        userId: vendorUser.id,
        vendorId: primaryVendorId,
        position: 'Direktur Operasional',
        isPrimaryPic: true
      }
    })
  }

  await seedSystemDefaults(prisma, adminUserId)
  await seedEmployees(prisma, adminUserId)
  const participants = await seedParticipants(prisma, adminUserId, { count: 250 })
  const participantUserIds = participants.map((p) => p.id)

  await seedExpertises(prisma, adminUserId)
  await seedCategories(prisma, adminUserId)
  await seedTrainings(prisma, adminUserId)
  await seedInstructors(prisma, adminUserId)
  await seedMaterials(prisma)
  await seedTrainingParticipants(prisma)

  const allTrainings = await prisma.training.findMany({
    where: { deletedAt: null },
    select: { id: true, status: true }
  })

  for (const training of allTrainings) {
    await seedTrainingEnrollments(prisma, adminUserId, {
      trainingId: training.id,
      participantUserIds,
      registrationsPerTraining: 35
    })

    if (training.status !== 'DRAFT' && training.status !== 'OPEN') {
      await seedSessionAttendances(prisma, training.id, adminUserId, 0.8)
    }
  }

  await seedAssessments(prisma, adminUserId)
  await seedAssignmentsDemo(prisma, { adminUserId })
  await seedQuizzesDemo(prisma, { adminUserId })
  await seedCertificates(prisma)
  await seedPostTraining(prisma, adminUserId)
  await seedLandingPageConfig(prisma, adminUserId)

  console.log('🎉 Modular seeding finished.')
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
