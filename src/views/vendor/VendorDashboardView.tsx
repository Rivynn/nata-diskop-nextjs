'use client'

import Link from 'next/link'

import Avatar from '@mui/material/Avatar'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import LinearProgress from '@mui/material/LinearProgress'
import Rating from '@mui/material/Rating'
import Typography from '@mui/material/Typography'

import type { VendorOverviewDTO } from '@/services/vendor/vendor-portal.service'
import VendorUnlinkedNotice from './VendorUnlinkedNotice'

import tableStyles from '@core/styles/table.module.css'

type Props = {
  data: VendorOverviewDTO
}

function getTierBadge(tier: 'TOP_1' | 'TOP_3' | 'PASSED', rank: number) {
  if (tier === 'TOP_1') {
    return { color: 'warning' as const, label: `#${rank} Terbaik` }
  }
  if (tier === 'TOP_3') {
    return { color: 'success' as const, label: `#${rank} Top 3` }
  }

  return { color: 'info' as const, label: `#${rank} Lulus` }
}

export default function VendorDashboardView({ data }: Props) {
  if (!data.linked || !data.company) {
    return (
      <div className='flex flex-col gap-6'>
        <div>
          <Typography variant='h4' className='font-bold'>
            Portal Mitra Vendor
          </Typography>
          <Typography variant='body2' color='text.secondary'>
            Selamat datang, {data.user.fullName}
          </Typography>
        </div>
        <VendorUnlinkedNotice email={data.user.email} />
      </div>
    )
  }

  const { company, stats, topGraduates, trainings, trainers } = data
  const activeMou = company.activeMou

  return (
    <div className='flex flex-col gap-6'>
      {/* Header Perusahaan & Status MoU */}
      <Card className='overflow-hidden border border-divider'>
        <CardContent className='flex flex-col gap-5 p-6 md:flex-row md:items-center md:justify-between'>
          <div className='flex items-start gap-4'>
            <Avatar
              src={company.logoUrl ?? undefined}
              variant='rounded'
              sx={{ width: 60, height: 60 }}
              className='bg-primary/10 text-primary font-bold text-xl'
            >
              {company.companyName.slice(0, 2).toUpperCase()}
            </Avatar>
            <div>
              <div className='flex flex-wrap items-center gap-2'>
                <Chip size='small' variant='outlined' label={company.vendorCode} />
                <Chip
                  size='small'
                  color={company.status === 'ACTIVE' ? 'success' : 'warning'}
                  variant='tonal'
                  label={company.status === 'ACTIVE' ? 'Mitra Aktif' : company.status}
                />
                {activeMou ? (
                  <Chip
                    size='small'
                    color={
                      activeMou.daysRemaining !== null && activeMou.daysRemaining <= 30
                        ? 'warning'
                        : 'info'
                    }
                    variant='tonal'
                    icon={<i className='tabler-file-certificate text-sm' />}
                    label={
                      activeMou.daysRemaining !== null
                        ? `MoU ${activeMou.status} (${activeMou.daysRemaining > 0 ? `${activeMou.daysRemaining} hari lagi` : 'Kedaluwarsa'})`
                        : `MoU ${activeMou.status}`
                    }
                  />
                ) : null}
              </div>
              <Typography variant='h4' className='mt-1.5 font-bold'>
                {company.companyName}
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                {company.industrySector} · {company.city} · PIC: {company.contactPerson}
              </Typography>
            </div>
          </div>

          <div className='flex flex-wrap gap-2.5'>
            <Button
              component={Link}
              href='/vendor/graduates'
              variant='contained'
              color='primary'
              startIcon={<i className='tabler-trophy' />}
            >
              Lulusan Terbaik & Rekap
            </Button>
            <Button
              component={Link}
              href='/vendor/mou'
              variant='outlined'
              color='secondary'
              startIcon={<i className='tabler-file-text' />}
            >
              Dokumen MoU
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 4 KPI Cards */}
      <Grid container spacing={4}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card>
            <CardContent className='flex items-center justify-between'>
              <div>
                <Typography variant='body2' color='text.secondary'>
                  Pelatihan Kerja Sama
                </Typography>
                <Typography variant='h4' className='mt-1 font-bold'>
                  {stats.totalTrainings}
                </Typography>
                <Typography variant='caption' color='success.main'>
                  {stats.activeTrainings} sedang berjalan / dibuka
                </Typography>
              </div>
              <div className='flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary'>
                <i className='tabler-school text-2xl' />
              </div>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card>
            <CardContent className='flex items-center justify-between'>
              <div>
                <Typography variant='body2' color='text.secondary'>
                  Instruktur Mitra Terikat
                </Typography>
                <Typography variant='h4' className='mt-1 font-bold'>
                  {stats.totalTrainers}
                </Typography>
                <Typography variant='caption' color='warning.main'>
                  Rata-rata rating ★ {stats.averageTrainerRating.toFixed(1)}
                </Typography>
              </div>
              <div className='flex h-12 w-12 items-center justify-center rounded-xl bg-info/10 text-info'>
                <i className='tabler-chalkboard text-2xl' />
              </div>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card>
            <CardContent className='flex items-center justify-between'>
              <div>
                <Typography variant='body2' color='text.secondary'>
                  Lulusan Siap Penyaluran
                </Typography>
                <Typography variant='h4' className='mt-1 font-bold'>
                  {stats.totalPassed}
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  Rasio kelulusan {stats.passRatePercent}% dari {stats.totalParticipants} peserta
                </Typography>
              </div>
              <div className='flex h-12 w-12 items-center justify-center rounded-xl bg-success/10 text-success'>
                <i className='tabler-award text-2xl' />
              </div>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card>
            <CardContent className='flex items-center justify-between'>
              <div>
                <Typography variant='body2' color='text.secondary'>
                  Sertifikat Diterbitkan
                </Typography>
                <Typography variant='h4' className='mt-1 font-bold'>
                  {stats.certificatesIssued}
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  Terverifikasi sistem DISKOP
                </Typography>
              </div>
              <div className='flex h-12 w-12 items-center justify-center rounded-xl bg-warning/10 text-warning'>
                <i className='tabler-certificate text-2xl' />
              </div>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Top Lulusan Terbaik */}
      <Card>
        <CardContent className='flex flex-wrap items-center justify-between gap-3 border-b border-divider'>
          <div className='flex items-center gap-2.5'>
            <div className='flex h-10 w-10 items-center justify-center rounded-xl bg-warning/15 text-warning'>
              <i className='tabler-trophy text-xl' />
            </div>
            <div>
              <Typography variant='h6' className='font-bold'>
                Kandidat Lulusan Terbaik (Rekomendasi Penyaluran)
              </Typography>
              <Typography variant='caption' color='text.secondary'>
                Diurutkan otomatis berdasarkan skor akhir, nilai praktik, persentase kehadiran, dan kelengkapan sertifikat
              </Typography>
            </div>
          </div>

          <Button
            component={Link}
            href='/vendor/graduates'
            size='small'
            variant='outlined'
            endIcon={<i className='tabler-arrow-right' />}
          >
            Semua Rekap Lulusan
          </Button>
        </CardContent>

        <div className='overflow-x-auto'>
          <table className={tableStyles.table}>
            <thead>
              <tr>
                <th>Peringkat</th>
                <th>Kandidat Lulusan</th>
                <th>Program Pelatihan</th>
                <th>Skor Akhir</th>
                <th>Kehadiran</th>
                <th>Sertifikat</th>
              </tr>
            </thead>
            <tbody>
              {topGraduates.length === 0 ? (
                <tr>
                  <td colSpan={6} className='py-8 text-center text-textSecondary'>
                    Belum ada peserta yang dinyatakan lulus pada pelatihan mitra.
                  </td>
                </tr>
              ) : (
                topGraduates.map(item => {
                  const badge = getTierBadge(item.tier, item.rank)

                  return (
                    <tr key={`${item.trainingId}-${item.participantId}`}>
                      <td>
                        <Chip
                          size='small'
                          color={badge.color}
                          variant={item.tier === 'TOP_1' ? 'filled' : 'tonal'}
                          label={badge.label}
                          className='font-semibold'
                        />
                      </td>
                      <td>
                        <div className='flex items-center gap-2.5'>
                          <Avatar src={item.avatarUrl ?? undefined} sx={{ width: 34, height: 34 }}>
                            {item.fullName.slice(0, 1).toUpperCase()}
                          </Avatar>
                          <div>
                            <Typography variant='body2' className='font-semibold'>
                              {item.fullName}
                            </Typography>
                            <Typography variant='caption' color='text.secondary'>
                              {[item.education, item.occupation || item.businessName, item.regencyName]
                                .filter(Boolean)
                                .join(' · ') || item.email}
                            </Typography>
                          </div>
                        </div>
                      </td>
                      <td>
                        <Typography variant='body2' className='font-medium'>
                          {item.trainingTitle}
                        </Typography>
                        <Typography variant='caption' color='text.secondary'>
                          {item.trainingCode}
                          {item.batchLabel ? ` · ${item.batchLabel}` : ''}
                        </Typography>
                      </td>
                      <td>
                        <Typography variant='body2' className='font-bold text-primary'>
                          {item.finalScore.toFixed(1)}
                          {item.gradeLabel ? ` (${item.gradeLabel})` : ''}
                        </Typography>
                        {item.practiceScore !== null ? (
                          <Typography variant='caption' color='text.secondary'>
                            Praktik: {item.practiceScore}
                          </Typography>
                        ) : null}
                      </td>
                      <td>
                        <Typography variant='body2'>{item.attendancePercent}%</Typography>
                      </td>
                      <td>
                        {item.certificateNumber ? (
                          <Chip
                            size='small'
                            color='success'
                            variant='tonal'
                            label={item.certificateNumber}
                          />
                        ) : (
                          <Chip size='small' variant='outlined' label='Proses Terbit' />
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Monitoring Pelatihan & Instruktur Ringkas */}
      <Grid container spacing={6}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Card className='h-full'>
            <CardContent className='flex flex-col gap-4'>
              <div className='flex items-center justify-between'>
                <div>
                  <Typography variant='h6' className='font-bold'>
                    Monitoring Pelatihan Kolaborasi
                  </Typography>
                  <Typography variant='caption' color='text.secondary'>
                    Progres kelas & tingkat kelulusan terkini
                  </Typography>
                </div>
                <Button component={Link} href='/vendor/trainings' size='small' variant='text'>
                  Detail Semua
                </Button>
              </div>
              <Divider />

              {trainings.length === 0 ? (
                <Typography variant='body2' color='text.secondary'>
                  Belum ada pelatihan yang terhubung dengan perusahaan Anda.
                </Typography>
              ) : (
                <div className='flex flex-col gap-3'>
                  {trainings.slice(0, 4).map(t => {
                    const sessionPct =
                      t.totalSessions > 0
                        ? Math.round((t.completedSessions / t.totalSessions) * 100)
                        : 0

                    return (
                      <div
                        key={t.id}
                        className='rounded-xl border border-divider p-3.5 transition hover:border-primary/40'
                      >
                        <div className='flex flex-wrap items-start justify-between gap-2'>
                          <div>
                            <Typography variant='subtitle2' className='font-bold'>
                              {t.title}
                            </Typography>
                            <Typography variant='caption' color='text.secondary'>
                              {t.code} · {t.totalParticipants} peserta · {t.passedCount} lulus
                              {t.averageScore !== null ? ` · Rata-rata ${t.averageScore}` : ''}
                            </Typography>
                          </div>
                          <Chip size='small' variant='tonal' color='primary' label={t.status} />
                        </div>
                        <div className='mt-2.5'>
                          <div className='mb-1 flex justify-between text-xs text-textSecondary'>
                            <span>Progres Sesi</span>
                            <span>
                              {t.completedSessions}/{t.totalSessions} sesi ({sessionPct}%)
                            </span>
                          </div>
                          <LinearProgress
                            variant='determinate'
                            value={sessionPct}
                            className='h-1.5 rounded-full'
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Card className='h-full'>
            <CardContent className='flex flex-col gap-4'>
              <div className='flex items-center justify-between'>
                <div>
                  <Typography variant='h6' className='font-bold'>
                    Instruktur Terikat Perusahaan
                  </Typography>
                  <Typography variant='caption' color='text.secondary'>
                    Performa mengajar & rating terbaru
                  </Typography>
                </div>
                <Button component={Link} href='/vendor/instructors' size='small' variant='text'>
                  Detail Semua
                </Button>
              </div>
              <Divider />

              {trainers.length === 0 ? (
                <Typography variant='body2' color='text.secondary'>
                  Belum ada instruktur yang ditautkan ke perusahaan ini.
                </Typography>
              ) : (
                <div className='flex flex-col gap-3'>
                  {trainers.slice(0, 4).map(tr => (
                    <div
                      key={tr.id}
                      className='flex items-center justify-between gap-3 rounded-xl border border-divider p-3'
                    >
                      <div className='flex min-w-0 items-center gap-3'>
                        <Avatar src={tr.avatarUrl ?? undefined}>
                          {tr.fullName.slice(0, 1).toUpperCase()}
                        </Avatar>
                        <div className='min-w-0'>
                          <Typography variant='subtitle2' className='truncate font-bold'>
                            {tr.fullName}
                          </Typography>
                          <Typography variant='caption' color='text.secondary' className='block truncate'>
                            {tr.specialization || tr.position || 'Instruktur Mitra'}
                          </Typography>
                          <Typography variant='caption' color='text.secondary'>
                            {tr.assignedTrainings.length} kelas · {tr.totalReviews} ulasan
                          </Typography>
                        </div>
                      </div>
                      <div className='text-right shrink-0'>
                        <Rating value={tr.rating} precision={0.1} readOnly size='small' />
                        <Typography variant='caption' className='block font-semibold'>
                          {tr.rating.toFixed(1)} / 5.0
                        </Typography>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </div>
  )
}
