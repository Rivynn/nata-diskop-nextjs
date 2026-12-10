import Link from 'next/link'
import type { Metadata } from 'next'

import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'

import { getAuthenticatedSession } from '@/libs/auth-session'
import { PublicRegistrationService } from '@/services/public/public-registration.service'
import TrainingRegisterView from '@/views/trainings/register/TrainingRegisterView'

type PageProps = {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const res = await PublicRegistrationService.getRegistrationContext(slug, null)

  if (!res.success || !res.data) {
    return {
      title: 'Pendaftaran Pelatihan | DISKOP Banjarbaru'
    }
  }

  return {
    title: `Daftar: ${res.data.training.title} | DISKOP Banjarbaru`,
    description: res.data.training.shortDescription
  }
}

export default async function PublicTrainingRegisterPage({ params }: PageProps) {
  const { slug } = await params
  const session = await getAuthenticatedSession()

  const result = await PublicRegistrationService.getRegistrationContext(
    slug,
    session?.userId ?? null
  )

  if (!result.success || !result.data) {
    return (
      <div className='mx-auto flex w-full max-w-[720px] flex-1 items-center justify-center px-4 py-16'>
        <Card variant='outlined' className='w-full rounded-2xl'>
          <CardContent className='flex flex-col items-center gap-4 p-8 text-center'>
            <div className='flex h-14 w-14 items-center justify-center rounded-full bg-error/10 text-error'>
              <i className='tabler-search-off text-3xl' />
            </div>
            <div>
              <Typography variant='h5' className='font-bold'>
                Pelatihan Tidak Ditemukan
              </Typography>
              <Typography variant='body2' color='text.secondary' className='mt-1'>
                {result.message ||
                  'Program pelatihan tidak tersedia atau telah dihapus dari katalog publik.'}
              </Typography>
            </div>
            <Button
              component={Link}
              href='/trainings'
              variant='contained'
              startIcon={<i className='tabler-arrow-left' />}
            >
              Kembali ke Katalog Pelatihan
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <TrainingRegisterView slug={slug} initialData={result.data} />
}
