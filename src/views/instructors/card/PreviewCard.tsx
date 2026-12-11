'use client'

import { useEffect, useState } from 'react'

import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'

import QRCode from 'qrcode'

import type { InstructorCardData } from '@/hooks/instructor/useInstructorCard'

import './print.css'

type PreviewCardProps = {
  instructorId?: string
  cardData?: InstructorCardData | null
  loading?: boolean
}

const PreviewCard = ({ instructorId, cardData }: PreviewCardProps) => {
  const trainingSession: InstructorCardData = cardData ?? {
    instructorId: instructorId || '-',
    trainerCode: instructorId || '-',
    instructorName: '-',
    avatar: '/images/avatars/default.png',
    role: 'Pelatih',
    trainingName: 'Belum ada penugasan pelatihan',
    trainingType: 'Program Pelatihan',
    trainingCode: '-',
    batch: '-',
    startDate: '-',
    endDate: '-',
    sessionCount: '-',
    location: '-',
    room: '-',
    organizer: 'Pemerintah Kota Banjarbaru',
    department: 'Dinas Koperasi dan Usaha Mikro',
    status: 'Aktif',
    isActive: true,
    verificationCode: '-'
  }

  return (
    <Card className='instructorCardPreview'>
      <CardContent className='!p-0'>
        <div className='instructorCard'>
          {/* HEADER */}
          <header className='instructorCardHeader'>
            <div className='instructorHeaderGrid' />
            <div className='instructorHeaderGlow instructorHeaderGlowOne' />
            <div className='instructorHeaderGlow instructorHeaderGlowTwo' />

            <div className='instructorHeaderTop'>
              <div className='instructorInstitution'>
                <div className='instructorInstitutionLogo'>
                  <img
                    src='/images/logos/logo-diskop.png'
                    alt={trainingSession.organizer}
                  />
                </div>

                <div className='instructorInstitutionInfo'>
                  <Typography className='instructorInstitutionName'>
                    {trainingSession.organizer.toUpperCase()}
                  </Typography>

                  <Typography className='instructorInstitutionDepartment'>
                    {trainingSession.department}
                  </Typography>
                </div>
              </div>

              <div className='instructorBrand'>
                <img
                  src='/images/logos/logo-diskop.png'
                  alt='DISKOP'
                  className='instructorBrandLogo'
                />

                <span className='instructorBrandCaption'>
                  TRAINING PLATFORM
                </span>
              </div>
            </div>

            <div className='instructorHeaderLine' />

            <div className='instructorHeaderBottom'>
              <div>
                <Typography className='instructorEyebrow'>
                  KARTU PELATIHAN
                </Typography>

                <Typography className='instructorTitle'>
                  Pelatih Sesi Pelatihan
                </Typography>
              </div>

              <div className='instructorCardId'>
                <span>ID PELATIH</span>
                <strong>{trainingSession.instructorId}</strong>
              </div>
            </div>
          </header>

          {/* BODY */}
          <main className='instructorCardBody'>
            <section className='instructorMain'>
              <div className='instructorIdentity'>
                <div className='instructorAvatar'>
                  <img
                    src={trainingSession.avatar}
                    alt={trainingSession.instructorName}
                  />
                </div>

                <div className='instructorIdentityInfo'>
                  <span className='instructorLabel'>NAMA PELATIH</span>

                  <Typography className='instructorName'>
                    {trainingSession.instructorName}
                  </Typography>

                  <div className='instructorActive'>
                    <span />
                    {trainingSession.role}
                  </div>
                </div>
              </div>

              <div className='instructorExpertise'>
                <div className='instructorExpertiseIcon'>
                  <i className='tabler-school' />
                </div>

                <div className='instructorExpertiseInfo'>
                  <span className='instructorLabel'>PELATIHAN</span>

                  <Typography className='instructorExpertiseName'>
                    {trainingSession.trainingName}
                  </Typography>

                  <Typography className='instructorExpertiseType'>
                    {trainingSession.trainingType}
                  </Typography>
                </div>
              </div>

              <div className='instructorMeta'>
                <div className='instructorMetaItem'>
                  <span>BATCH</span>
                  <strong>{trainingSession.batch}</strong>
                </div>

                <div className='instructorMetaItem'>
                  <span>SESI</span>
                  <strong>{trainingSession.sessionCount}</strong>
                </div>

                <div className='instructorMetaItem'>
                  <span>STATUS</span>
                  <strong>{trainingSession.status}</strong>
                </div>
              </div>
            </section>

            <aside className='instructorVerification'>
              <span className='instructorVerificationTitle'>VERIFIKASI KARTU</span>

              <div className='instructorQrWrapper'>
                <CardVerificationQR
                  code={
                    trainingSession.publicId ||
                    trainingSession.trainerCode ||
                    trainingSession.instructorId
                  }
                  trainingCode={trainingSession.trainingCode}
                />
              </div>

              <span className='instructorVerificationText'>
                Scan untuk memverifikasi
                <br />
                penugasan pelatih
              </span>

              <div className='instructorVerificationCode'>
                <span>KODE VERIFIKASI</span>
                <strong>{trainingSession.verificationCode}</strong>
              </div>
            </aside>
          </main>

          {/* FOOTER */}
          <footer className='instructorCardFooter'>
            <div className='instructorOrganizer'>
              <span>PERIODE PELATIHAN</span>
              <strong>
                {trainingSession.startDate} — {trainingSession.endDate}
              </strong>
            </div>

            <div className='instructorCertification'>
              <span>LOKASI</span>
              <strong>{trainingSession.location}</strong>
            </div>

            <div className='instructorFooterStatus'>
              <span className='instructorStatusDot' />
              <span>{trainingSession.trainingCode}</span>
            </div>

            <div className='instructorSeal'>
              <i className='tabler-chalkboard' />
            </div>
          </footer>
        </div>
      </CardContent>
    </Card>
  )
}

const CardVerificationQR = ({
  code,
  trainingCode
}: {
  code: string
  trainingCode?: string
}) => {
  const [qrDataUrl, setQrDataUrl] = useState('')

  useEffect(() => {
    let active = true
    const cleanCode = (code || '').trim()
    if (!cleanCode || cleanCode === '-') {
      setQrDataUrl('')
      return
    }

    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    const params = new URLSearchParams({ type: 'trainer' })
    if (trainingCode && trainingCode !== '-') {
      params.set('training', trainingCode)
    }

    const verifyUrl = `${origin}/verify/card/${encodeURIComponent(cleanCode)}?${params.toString()}`

    QRCode.toDataURL(verifyUrl, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' }
    })
      .then(url => {
        if (active) setQrDataUrl(url)
      })
      .catch(() => {
        if (active) setQrDataUrl('')
      })

    return () => {
      active = false
    }
  }, [code, trainingCode])

  if (!qrDataUrl) {
    return <Skeleton variant='rounded' width='100%' height='100%' />
  }

  return (
    <img
      src={qrDataUrl}
      alt={`QR Verifikasi Pelatih ${code}`}
      className='is-full bs-full object-contain'
    />
  )
}

export default PreviewCard
