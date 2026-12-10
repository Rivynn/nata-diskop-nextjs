'use client'

import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'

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
                <CardVerificationQR value={trainingSession.verificationCode} />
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

const CardVerificationQR = ({ value }: { value: string }) => {
  const size = 21
  const hashSeed = Array.from(value || 'DISKOP').reduce(
    (acc, ch, i) => (acc * 31 + ch.charCodeAt(0) * (i + 1)) % 1000000007,
    7
  )

  const isFinderCell = (r: number, c: number) => {
    const inBox = (br: number, bc: number) =>
      r >= br && r < br + 7 && c >= bc && c < bc + 7
    const boxEdge = (br: number, bc: number) =>
      inBox(br, bc) &&
      (r === br || r === br + 6 || c === bc || c === bc + 6)
    const boxCenter = (br: number, bc: number) =>
      r >= br + 2 && r <= br + 4 && c >= bc + 2 && c <= bc + 4

    return (
      boxEdge(0, 0) ||
      boxCenter(0, 0) ||
      boxEdge(0, size - 7) ||
      boxCenter(0, size - 7) ||
      boxEdge(size - 7, 0) ||
      boxCenter(size - 7, 0)
    )
  }

  const isFinderClear = (r: number, c: number) => {
    const nearTopLeft = r <= 7 && c <= 7 && !isFinderCell(r, c)
    const nearTopRight = r <= 7 && c >= size - 8 && !isFinderCell(r, c)
    const nearBottomLeft = r >= size - 8 && c <= 7 && !isFinderCell(r, c)
    return nearTopLeft || nearTopRight || nearBottomLeft
  }

  const cells: boolean[] = []
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isFinderCell(r, c)) {
        cells.push(true)
      } else if (isFinderClear(r, c)) {
        cells.push(false)
      } else {
        const bit = ((hashSeed ^ (r * 73 + c * 137 + r * c * 19)) >>> ((r + c) % 16)) & 1
        cells.push(bit === 1)
      }
    }
  }

  return (
    <div
      className='instructorQr'
      style={{
        gridTemplateColumns: `repeat(${size}, 1fr)`,
        gridTemplateRows: `repeat(${size}, 1fr)`
      }}
    >
      {cells.map((dark, idx) => (
        <span
          key={idx}
          className={dark ? 'instructorQrDark' : 'instructorQrLight'}
        />
      ))}
    </div>
  )
}

export default PreviewCard
