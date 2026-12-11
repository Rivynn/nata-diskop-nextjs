import { notFound, redirect } from 'next/navigation'

import { prisma } from '@/libs/prisma'

type PageProps = {
  params: Promise<{ sessionId: string }>
  searchParams: Promise<{ code?: string }>
}

export const dynamic = 'force-dynamic'

export default async function AttendanceQrRedirectPage({
  params,
  searchParams
}: PageProps) {
  const { sessionId } = await params
  const { code } = await searchParams

  const session = await prisma.trainingSession.findUnique({
    where: { id: sessionId },
    select: {
      trainingId: true,
      attendanceCode: true
    }
  })

  if (!session) {
    notFound()
  }

  const resolvedCode = (code || session.attendanceCode || '').trim()
  const target = `/participant/trainings/${encodeURIComponent(
    session.trainingId
  )}/learning/attendance/qr${
    resolvedCode ? `?code=${encodeURIComponent(resolvedCode)}` : ''
  }`

  redirect(target)
}
