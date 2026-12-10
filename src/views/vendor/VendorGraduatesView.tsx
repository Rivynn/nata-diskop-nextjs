'use client'

import { useMemo, useState } from 'react'

import Avatar from '@mui/material/Avatar'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import FormControlLabel from '@mui/material/FormControlLabel'
import Grid from '@mui/material/Grid2'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
import type {
  VendorCompanySummaryDTO,
  VendorGraduateRankDTO,
  VendorTrainingMonitorDTO
} from '@/services/vendor/vendor-portal.service'
import VendorUnlinkedNotice from './VendorUnlinkedNotice'

import tableStyles from '@core/styles/table.module.css'

type Props = {
  linked: boolean
  userEmail?: string | null
  company: VendorCompanySummaryDTO | null
  trainings: VendorTrainingMonitorDTO[]
  graduates: VendorGraduateRankDTO[]
  initialTrainingId?: string
}

function escapeCsvCell(val: unknown): string {
  const s = String(val ?? '')

  return `"${s.replace(/"/g, '""')}"`
}

export default function VendorGraduatesView({
  linked,
  userEmail,
  company,
  trainings,
  graduates,
  initialTrainingId = 'all'
}: Props) {
  const [trainingFilter, setTrainingFilter] = useState(initialTrainingId || 'all')
  const [minScoreFilter, setMinScoreFilter] = useState('0')
  const [certificateOnly, setCertificateOnly] = useState(false)
  const [search, setSearch] = useState('')
  const [selectedCandidate, setSelectedCandidate] = useState<VendorGraduateRankDTO | null>(null)

  const filteredGraduates = useMemo(() => {
    const q = search.trim().toLowerCase()
    const minScore = Number(minScoreFilter) || 0

    const list = graduates.filter(g => {
      if (trainingFilter !== 'all' && g.trainingId !== trainingFilter) return false
      if (g.finalScore < minScore) return false
      if (certificateOnly && !g.certificateNumber) return false

      if (!q) return true

      return (
        g.fullName.toLowerCase().includes(q) ||
        (g.participantCode ?? '').toLowerCase().includes(q) ||
        (g.education ?? '').toLowerCase().includes(q) ||
        (g.major ?? '').toLowerCase().includes(q) ||
        (g.occupation ?? '').toLowerCase().includes(q) ||
        (g.businessName ?? '').toLowerCase().includes(q) ||
        (g.regencyName ?? '').toLowerCase().includes(q) ||
        (g.certificateNumber ?? '').toLowerCase().includes(q) ||
        g.trainingTitle.toLowerCase().includes(q)
      )
    })

    return list.map((item, idx) => ({
      ...item,
      displayRank: idx + 1
    }))
  }, [graduates, trainingFilter, minScoreFilter, certificateOnly, search])

  const topThree = useMemo(() => filteredGraduates.slice(0, 3), [filteredGraduates])

  const handleExportCsv = () => {
    const headers = [
      'Peringkat',
      'Nama Lengkap',
      'Kode Peserta',
      'Email',
      'No HP',
      'Pendidikan',
      'Jurusan',
      'Pekerjaan/Usaha',
      'Domisili',
      'Kode Pelatihan',
      'Judul Pelatihan',
      'Kehadiran (%)',
      'Nilai Tugas',
      'Nilai Ujian',
      'Nilai Praktik',
      'Skor Akhir',
      'Predikat',
      'Nomor Sertifikat'
    ]

    const rows = filteredGraduates.map(item => [
      item.displayRank,
      item.fullName,
      item.participantCode ?? '-',
      item.email ?? '-',
      item.phone ?? '-',
      item.education ?? '-',
      item.major ?? '-',
      item.businessName ? `${item.occupation ?? 'Usaha'} (${item.businessName})` : item.occupation ?? '-',
      [item.regencyName, item.provinceName].filter(Boolean).join(', ') || '-',
      item.trainingCode,
      item.trainingTitle,
      item.attendancePercent,
      item.taskScore ?? '-',
      item.examScore ?? '-',
      item.practiceScore ?? '-',
      item.finalScore.toFixed(2),
      item.gradeLabel ?? '-',
      item.certificateNumber ?? '-'
    ])

    const csv = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map(row => row.map(escapeCsvCell).join(','))
    ].join('\n')

    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `rekap-lulusan-${company?.vendorCode ?? 'vendor'}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  if (!linked || !company) {
    return <VendorUnlinkedNotice email={userEmail} />
  }

  return (
    <div className='flex flex-col gap-6'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div>
          <Typography variant='h4' className='font-bold'>
            Rekap Hasil & Kandidat Lulusan Terbaik
          </Typography>
          <Typography variant='body2' color='text.secondary'>
            Pemeringkatan otomatis peserta lulus untuk rekomendasi penyaluran kerja sama {company.companyName}
          </Typography>
        </div>

        <Button
          variant='contained'
          color='success'
          onClick={handleExportCsv}
          disabled={filteredGraduates.length === 0}
          startIcon={<i className='tabler-file-spreadsheet' />}
        >
          Ekspor Rekap CSV ({filteredGraduates.length})
        </Button>
      </div>

      {/* Podium Top 3 */}
      {topThree.length > 0 ? (
        <Grid container spacing={4}>
          {topThree.map((item, idx) => (
            <Grid key={`${item.trainingId}-${item.participantId}`} size={{ xs: 12, md: 4 }}>
              <Card
                variant='outlined'
                className={idx === 0 ? 'border-warning bg-warning/5' : 'border-success/40'}
              >
                <CardContent className='flex flex-col gap-3 p-5'>
                  <div className='flex items-center justify-between'>
                    <Chip
                      size='small'
                      color={idx === 0 ? 'warning' : 'success'}
                      variant={idx === 0 ? 'filled' : 'tonal'}
                      icon={<i className='tabler-trophy text-sm' />}
                      label={`Peringkat #${item.displayRank}`}
                      className='font-bold'
                    />
                    <Typography variant='h5' className='font-extrabold text-primary'>
                      {item.finalScore.toFixed(1)}
                    </Typography>
                  </div>

                  <div className='flex items-center gap-3'>
                    <Avatar src={item.avatarUrl ?? undefined} sx={{ width: 44, height: 44 }}>
                      {item.fullName.slice(0, 1).toUpperCase()}
                    </Avatar>
                    <div className='min-w-0'>
                      <Typography variant='subtitle1' className='truncate font-bold'>
                        {item.fullName}
                      </Typography>
                      <Typography variant='caption' color='text.secondary' className='block truncate'>
                        {[item.education, item.major || item.occupation, item.regencyName]
                          .filter(Boolean)
                          .join(' · ') || item.trainingTitle}
                      </Typography>
                    </div>
                  </div>

                  <Divider />

                  <div className='flex items-center justify-between text-xs'>
                    <span className='text-textSecondary truncate max-is-[65%]'>
                      {item.trainingTitle}
                    </span>
                    <span className='font-semibold'>Hadir {item.attendancePercent}%</span>
                  </div>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      ) : null}

      {/* Filter & Tabel Lulusan */}
      <Card>
        <CardContent className='flex flex-col gap-4 border-b border-divider'>
          <div className='flex flex-wrap items-center gap-3'>
            <CustomTextField
              size='small'
              placeholder='Cari nama, jurusan, usaha, atau sertifikat...'
              value={search}
              onChange={e => setSearch(e.target.value)}
              className='min-is-[240px] flex-1'
            />

            <CustomTextField
              select
              size='small'
              value={trainingFilter}
              onChange={e => setTrainingFilter(e.target.value)}
              className='min-is-[220px]'
            >
              <MenuItem value='all'>Semua Pelatihan Mitra</MenuItem>
              {trainings.map(t => (
                <MenuItem key={t.id} value={t.id}>
                  {t.title} ({t.passedCount} lulus)
                </MenuItem>
              ))}
            </CustomTextField>

            <CustomTextField
              select
              size='small'
              value={minScoreFilter}
              onChange={e => setMinScoreFilter(e.target.value)}
              className='min-is-[150px]'
            >
              <MenuItem value='0'>Semua Nilai</MenuItem>
              <MenuItem value='75'>Skor ≥ 75</MenuItem>
              <MenuItem value='85'>Skor ≥ 85</MenuItem>
              <MenuItem value='90'>Skor ≥ 90</MenuItem>
            </CustomTextField>

            <FormControlLabel
              control={
                <Checkbox
                  size='small'
                  checked={certificateOnly}
                  onChange={e => setCertificateOnly(e.target.checked)}
                />
              }
              label={<span className='text-sm'>Hanya Bersertifikat</span>}
            />
          </div>
        </CardContent>

        <div className='overflow-x-auto'>
          <table className={tableStyles.table}>
            <thead>
              <tr>
                <th>Peringkat</th>
                <th>Kandidat Lulusan</th>
                <th>Latar Belakang & Kontak</th>
                <th>Pelatihan</th>
                <th>Rincian Nilai</th>
                <th>Sertifikat</th>
                <th className='text-right'>Detail</th>
              </tr>
            </thead>
            <tbody>
              {filteredGraduates.length === 0 ? (
                <tr>
                  <td colSpan={7} className='py-10 text-center text-textSecondary'>
                    Belum ada data lulusan yang memenuhi kriteria filter.
                  </td>
                </tr>
              ) : (
                filteredGraduates.map(item => (
                  <tr key={`${item.trainingId}-${item.participantId}`}>
                    <td>
                      <Chip
                        size='small'
                        color={
                          item.displayRank === 1
                            ? 'warning'
                            : item.displayRank <= 3
                              ? 'success'
                              : 'info'
                        }
                        variant={item.displayRank === 1 ? 'filled' : 'tonal'}
                        label={`#${item.displayRank}`}
                        className='font-bold'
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
                            {item.participantCode || '-'}
                            {item.regencyName ? ` · ${item.regencyName}` : ''}
                          </Typography>
                        </div>
                      </div>
                    </td>
                    <td>
                      <Typography variant='body2'>
                        {[item.education, item.major].filter(Boolean).join(' · ') || '-'}
                      </Typography>
                      <Typography variant='caption' color='text.secondary' className='block'>
                        {item.businessName
                          ? `${item.occupation ?? 'UMKM'} (${item.businessName})`
                          : item.occupation || '-'}
                      </Typography>
                      <Typography variant='caption' color='text.disabled'>
                        {[item.phone, item.email].filter(Boolean).join(' · ')}
                      </Typography>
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
                      <div className='flex items-center gap-2'>
                        <Typography variant='subtitle2' className='font-bold text-primary'>
                          {item.finalScore.toFixed(1)}
                        </Typography>
                        {item.gradeLabel ? (
                          <Chip size='small' variant='tonal' color='success' label={item.gradeLabel} />
                        ) : null}
                      </div>
                      <Typography variant='caption' color='text.secondary'>
                        Hadir {item.attendancePercent}%
                        {item.practiceScore !== null ? ` · Praktik ${item.practiceScore}` : ''}
                      </Typography>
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
                        <Chip size='small' variant='outlined' label='Belum Terbit' />
                      )}
                    </td>
                    <td className='text-right'>
                      <Tooltip title='Lihat Detail Evaluasi Kandidat'>
                        <IconButton size='small' onClick={() => setSelectedCandidate(item)}>
                          <i className='tabler-eye text-lg text-primary' />
                        </IconButton>
                      </Tooltip>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modal Detail Lulusan */}
      <Dialog
        open={Boolean(selectedCandidate)}
        onClose={() => setSelectedCandidate(null)}
        maxWidth='sm'
        fullWidth
      >
        {selectedCandidate ? (
          <>
            <DialogTitle className='flex items-center justify-between gap-2'>
              <span>Detail Lulusan: {selectedCandidate.fullName}</span>
              <Chip
                size='small'
                color='primary'
                label={`Skor ${selectedCandidate.finalScore.toFixed(1)}`}
              />
            </DialogTitle>
            <DialogContent className='flex flex-col gap-4'>
              <div className='grid grid-cols-2 gap-3 rounded-xl border border-divider p-3.5 text-sm'>
                <div>
                  <Typography variant='caption' color='text.secondary'>
                    Program Pelatihan
                  </Typography>
                  <Typography variant='body2' className='font-semibold'>
                    {selectedCandidate.trainingTitle}
                  </Typography>
                </div>
                <div>
                  <Typography variant='caption' color='text.secondary'>
                    Nomor Sertifikat
                  </Typography>
                  <Typography variant='body2' className='font-semibold'>
                    {selectedCandidate.certificateNumber || 'Belum diterbitkan'}
                  </Typography>
                </div>
                <div>
                  <Typography variant='caption' color='text.secondary'>
                    Pendidikan / Keahlian
                  </Typography>
                  <Typography variant='body2'>
                    {[selectedCandidate.education, selectedCandidate.major]
                      .filter(Boolean)
                      .join(' · ') || '-'}
                  </Typography>
                </div>
                <div>
                  <Typography variant='caption' color='text.secondary'>
                    Kontak Penyaluran
                  </Typography>
                  <Typography variant='body2'>
                    {[selectedCandidate.phone, selectedCandidate.email].filter(Boolean).join(' · ') ||
                      '-'}
                  </Typography>
                </div>
              </div>

              <div>
                <Typography variant='subtitle2' className='mb-2 font-bold'>
                  Komponen Penilaian
                </Typography>
                <div className='grid grid-cols-2 gap-2.5 sm:grid-cols-4'>
                  <div className='rounded-lg bg-actionHover/50 p-2.5 text-center'>
                    <Typography variant='caption' color='text.secondary'>
                      Kehadiran
                    </Typography>
                    <Typography variant='h6' className='font-bold'>
                      {selectedCandidate.attendancePercent}%
                    </Typography>
                  </div>
                  <div className='rounded-lg bg-actionHover/50 p-2.5 text-center'>
                    <Typography variant='caption' color='text.secondary'>
                      Tugas
                    </Typography>
                    <Typography variant='h6' className='font-bold'>
                      {selectedCandidate.taskScore ?? '-'}
                    </Typography>
                  </div>
                  <div className='rounded-lg bg-actionHover/50 p-2.5 text-center'>
                    <Typography variant='caption' color='text.secondary'>
                      Ujian
                    </Typography>
                    <Typography variant='h6' className='font-bold'>
                      {selectedCandidate.examScore ?? '-'}
                    </Typography>
                  </div>
                  <div className='rounded-lg bg-actionHover/50 p-2.5 text-center'>
                    <Typography variant='caption' color='text.secondary'>
                      Praktik
                    </Typography>
                    <Typography variant='h6' className='font-bold'>
                      {selectedCandidate.practiceScore ?? '-'}
                    </Typography>
                  </div>
                </div>
              </div>

              {selectedCandidate.feedback ? (
                <div className='rounded-xl border border-divider p-3.5'>
                  <Typography variant='caption' color='text.secondary'>
                    Catatan Evaluasi Pelatih
                  </Typography>
                  <Typography variant='body2' className='mt-1'>
                    {selectedCandidate.feedback}
                  </Typography>
                </div>
              ) : null}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setSelectedCandidate(null)} variant='contained'>
                Tutup
              </Button>
            </DialogActions>
          </>
        ) : null}
      </Dialog>
    </div>
  )
}
