'use client'

import { useMemo, useState } from 'react'

import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Divider from '@mui/material/Divider'
import Drawer from '@mui/material/Drawer'
import Grid from '@mui/material/Grid2'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'
import CustomTextField from '@core/components/mui/TextField'

import { useParticipantRegistrations } from '@/hooks/participant/useParticipantRegistrations'
import type { ParticipantRegistrationItem } from '@/services/participant/participantRegistration.service'

import './ParticipantRegistrationsView.css'

const statusMeta: Record<
  ParticipantRegistrationItem['registrationStatus'],
  {
    label: string
    color: 'warning' | 'success' | 'error' | 'info' | 'secondary'
    icon: string
  }
> = {
  PENDING: { label: 'Menunggu ACC', color: 'warning', icon: 'tabler-hourglass' },
  WAITLISTED: { label: 'Daftar Tunggu', color: 'info', icon: 'tabler-clock-pause' },
  APPROVED: { label: 'Disetujui', color: 'success', icon: 'tabler-circle-check' },
  REJECTED: { label: 'Ditolak', color: 'error', icon: 'tabler-circle-x' },
  CANCELLED: { label: 'Dibatalkan', color: 'secondary', icon: 'tabler-ban' }
}

const docStatusMeta: Record<
  'PENDING' | 'APPROVED' | 'REJECTED',
  { label: string; color: 'warning' | 'success' | 'error' }
> = {
  PENDING: { label: 'Cek Berkas', color: 'warning' },
  APPROVED: { label: 'Valid', color: 'success' },
  REJECTED: { label: 'Ditolak', color: 'error' }
}

type TimelineStep = {
  title: string
  sub: string
  state: 'done' | 'active' | 'error' | 'cancelled' | 'upcoming'
  connectorToNext?: 'done' | 'error' | 'none'
  icon: string
}

const buildTimeline = (item: ParticipantRegistrationItem): TimelineStep[] => {
  const tglDaftar = new Date(item.registeredAt).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short'
  })

  if (item.registrationStatus === 'APPROVED') {
    return [
      { title: 'Terkirim', sub: tglDaftar, state: 'done', connectorToNext: 'done', icon: 'tabler-check' },
      {
        title: 'Dicek Admin',
        sub: item.reviewedByName ? `ACC • ${item.reviewedByName.split(' ')[0]}` : 'Selesai',
        state: 'done',
        connectorToNext: 'done',
        icon: 'tabler-check'
      },
      { title: 'Disetujui', sub: 'Siap kelas', state: 'done', connectorToNext: 'none', icon: 'tabler-check' }
    ]
  }

  if (item.registrationStatus === 'REJECTED') {
    return [
      { title: 'Terkirim', sub: tglDaftar, state: 'done', connectorToNext: 'done', icon: 'tabler-check' },
      { title: 'Dicek Admin', sub: 'Selesai cek', state: 'done', connectorToNext: 'error', icon: 'tabler-check' },
      { title: 'Ditolak', sub: 'Lihat catatan', state: 'error', connectorToNext: 'none', icon: 'tabler-x' }
    ]
  }

  if (item.registrationStatus === 'CANCELLED') {
    return [
      { title: 'Terkirim', sub: tglDaftar, state: 'done', connectorToNext: 'none', icon: 'tabler-check' },
      { title: 'Dibatalkan', sub: 'Oleh peserta', state: 'cancelled', connectorToNext: 'none', icon: 'tabler-ban' },
      { title: 'Ditutup', sub: 'Tidak lanjut', state: 'upcoming', connectorToNext: 'none', icon: 'tabler-minus' }
    ]
  }

  return [
    { title: 'Terkirim', sub: tglDaftar, state: 'done', connectorToNext: 'none', icon: 'tabler-check' },
    {
      title: item.registrationStatus === 'WAITLISTED' ? 'Daftar Tunggu' : 'Cek Admin',
      sub: 'Proses verifikasi',
      state: 'active',
      connectorToNext: 'none',
      icon: 'tabler-clock-hour-4'
    },
    { title: 'Keputusan', sub: 'Menunggu ACC', state: 'upcoming', connectorToNext: 'none', icon: 'tabler-circle-dot' }
  ]
}

const getInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() ?? '')
    .join('') || 'IN'

const ParticipantRegistrationsView = () => {
  const {
    summary,
    registrations,
    loading,
    cancellingId,
    error,
    successMessage,
    refetch,
    cancelRegistration
  } = useParticipantRegistrations()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [selectedReg, setSelectedReg] = useState<ParticipantRegistrationItem | null>(null)

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase()

    return registrations.filter(item => {
      const matchStatus = statusFilter === 'ALL' || item.registrationStatus === statusFilter
      const trainerMatch = item.instructors.some(inst => inst.fullName.toLowerCase().includes(q))
      const matchQuery =
        !q ||
        item.registrationCode.toLowerCase().includes(q) ||
        item.trainingTitle.toLowerCase().includes(q) ||
        item.trainingCode.toLowerCase().includes(q) ||
        (item.batchLabel ?? '').toLowerCase().includes(q) ||
        trainerMatch

      return matchStatus && matchQuery
    })
  }, [registrations, search, statusFilter])

  const activeDetail = useMemo(() => {
    if (!selectedReg) return null
    return registrations.find(r => r.id === selectedReg.id) ?? selectedReg
  }, [registrations, selectedReg])

  return (
    <Grid container spacing={4}>
      {successMessage && (
        <Grid size={{ xs: 12 }}>
          <Alert severity='success'>{successMessage}</Alert>
        </Grid>
      )}

      {error && (
        <Grid size={{ xs: 12 }}>
          <Alert
            severity='error'
            action={
              <Tooltip title='Muat Ulang'>
                <IconButton color='inherit' size='small' onClick={refetch}>
                  <i className='tabler-refresh' />
                </IconButton>
              </Tooltip>
            }
          >
            {error}
          </Alert>
        </Grid>
      )}

      {/* Ringkasan 4 Kolom */}
      <Grid size={{ xs: 6, md: 3 }}>
        <Card>
          <CardContent className='flex items-center justify-between py-4 px-5'>
            <div>
              <Typography variant='caption' color='text.secondary'>
                Total Pengajuan
              </Typography>
              <Typography variant='h5' className='font-semibold'>
                {summary.total}
              </Typography>
            </div>
            <CustomAvatar skin='light' variant='rounded' size={38} color='primary'>
              <i className='tabler-clipboard-list text-[20px]' />
            </CustomAvatar>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 6, md: 3 }}>
        <Card>
          <CardContent className='flex items-center justify-between py-4 px-5'>
            <div>
              <Typography variant='caption' color='text.secondary'>
                Menunggu ACC
              </Typography>
              <Typography variant='h5' className='font-semibold'>
                {summary.pending}
              </Typography>
            </div>
            <CustomAvatar skin='light' variant='rounded' size={38} color='warning'>
              <i className='tabler-hourglass text-[20px]' />
            </CustomAvatar>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 6, md: 3 }}>
        <Card>
          <CardContent className='flex items-center justify-between py-4 px-5'>
            <div>
              <Typography variant='caption' color='text.secondary'>
                Disetujui
              </Typography>
              <Typography variant='h5' className='font-semibold'>
                {summary.approved}
              </Typography>
            </div>
            <CustomAvatar skin='light' variant='rounded' size={38} color='success'>
              <i className='tabler-circle-check text-[20px]' />
            </CustomAvatar>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 6, md: 3 }}>
        <Card>
          <CardContent className='flex items-center justify-between py-4 px-5'>
            <div>
              <Typography variant='caption' color='text.secondary'>
                Ditolak / Batal
              </Typography>
              <Typography variant='h5' className='font-semibold'>
                {summary.rejectedOrCancelled}
              </Typography>
            </div>
            <CustomAvatar skin='light' variant='rounded' size={38} color='error'>
              <i className='tabler-circle-x text-[20px]' />
            </CustomAvatar>
          </CardContent>
        </Card>
      </Grid>

      {/* Filter Bar */}
      <Grid size={{ xs: 12 }}>
        <Card>
          <CardContent className='flex flex-wrap items-center justify-between gap-3 py-3.5 px-5'>
            <div className='flex items-center gap-2.5'>
              <i className='tabler-route text-[20px] text-primary' />
              <Typography variant='h6' className='font-semibold'>
                Pantauan Status Pendaftaran
              </Typography>
            </div>

            <div className='flex flex-wrap items-center gap-2.5'>
              <CustomTextField
                select
                size='small'
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className='min-is-36'
              >
                <MenuItem value='ALL'>Semua Status</MenuItem>
                <MenuItem value='PENDING'>Menunggu ACC</MenuItem>
                <MenuItem value='WAITLISTED'>Daftar Tunggu</MenuItem>
                <MenuItem value='APPROVED'>Disetujui</MenuItem>
                <MenuItem value='REJECTED'>Ditolak</MenuItem>
                <MenuItem value='CANCELLED'>Dibatalkan</MenuItem>
              </CustomTextField>

              <CustomTextField
                size='small'
                placeholder='Cari pelatihan / pelatih...'
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>
      </Grid>

      {/* Daftar Kartu Pendaftaran */}
      {loading ? (
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardContent className='flex justify-center py-10'>
              <CircularProgress size={28} />
            </CardContent>
          </Card>
        </Grid>
      ) : filteredItems.length === 0 ? (
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardContent className='flex flex-col items-center text-center py-10 gap-2.5'>
              <CustomAvatar skin='light' variant='rounded' size={46} color='primary'>
                <i className='tabler-inbox-off text-[24px]' />
              </CustomAvatar>
              <Typography variant='subtitle1' className='font-semibold'>
                Tidak ada data pendaftaran
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                Belum ada pengajuan yang cocok dengan filter saat ini.
              </Typography>
              <Button
                component={Link}
                href='/participant/catalog'
                size='small'
                variant='contained'
                startIcon={<i className='tabler-compass' />}
              >
                Cari Pelatihan
              </Button>
            </CardContent>
          </Card>
        </Grid>
      ) : (
        filteredItems.map(item => {
          const meta = statusMeta[item.registrationStatus]
          const steps = buildTimeline(item)
          const canCancel = ['PENDING', 'WAITLISTED'].includes(item.registrationStatus)
          const leadTrainer = item.instructors[0] ?? null
          const noteText =
            item.registrationStatus === 'REJECTED'
              ? item.rejectionReason || 'Pengajuan belum disetujui.'
              : item.adminNotes || null

          return (
            <Grid key={item.id} size={{ xs: 12 }}>
              <Card className='reg-track-card'>
                <CardContent className='py-4 px-5'>
                  <Grid container spacing={3.5} alignItems='center'>
                    {/* Kiri: Cover Thumbnail + Judul + Deskripsi + Pelatih */}
                    <Grid size={{ xs: 12, lg: 5 }}>
                      <div className='flex items-start gap-3.5'>
                        <div className='reg-cover-box'>
                          {item.coverUrl ? (
                            <img src={item.coverUrl} alt={item.trainingTitle} />
                          ) : (
                            <i className='tabler-school text-[24px] text-primary' />
                          )}
                        </div>

                        <div className='min-w-0 flex-1'>
                          <div className='flex flex-wrap items-center gap-1.5 mbe-1'>
                            <Typography variant='caption' color='text.secondary' className='font-medium'>
                              {item.registrationCode}
                            </Typography>
                            {item.batchLabel && (
                              <Chip size='small' variant='outlined' label={item.batchLabel} />
                            )}
                            {item.startDate && (
                              <Typography variant='caption' color='text.secondary'>
                                •{' '}
                                {new Date(item.startDate).toLocaleDateString('id-ID', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric'
                                })}
                              </Typography>
                            )}
                          </div>

                          <Typography variant='subtitle1' className='font-semibold leading-snug'>
                            {item.trainingTitle}
                          </Typography>

                          {item.shortDescription && (
                            <Typography
                              variant='body2'
                              color='text.secondary'
                              className='line-clamp-2 mts-0.5 text-xs leading-relaxed'
                            >
                              {item.shortDescription}
                            </Typography>
                          )}

                          {/* Info Pelatih + Avatar */}
                          <div className='flex flex-wrap items-center justify-between gap-2 mts-2'>
                            {leadTrainer ? (
                              <Tooltip
                                title={
                                  leadTrainer.specialization
                                    ? `${leadTrainer.fullName} — ${leadTrainer.specialization}`
                                    : leadTrainer.fullName
                                }
                              >
                                <div className='inline-flex items-center gap-2 min-w-0'>
                                  <CustomAvatar
                                    src={leadTrainer.avatarUrl ?? undefined}
                                    skin='light'
                                    size={24}
                                    color='primary'
                                    className='text-[11px] font-semibold'
                                  >
                                    {!leadTrainer.avatarUrl && getInitials(leadTrainer.fullName)}
                                  </CustomAvatar>
                                  <Typography variant='caption' className='font-medium truncate'>
                                    {leadTrainer.fullName}
                                  </Typography>
                                  {item.instructors.length > 1 && (
                                    <Typography variant='caption' color='text.secondary'>
                                      +{item.instructors.length - 1}
                                    </Typography>
                                  )}
                                </div>
                              </Tooltip>
                            ) : (
                              <span className='inline-flex items-center gap-1 text-xs text-textSecondary'>
                                <i className='tabler-user-question text-[14px]' />
                                Pelatih menyusul
                              </span>
                            )}

                            {noteText && (
                              <Tooltip title={noteText}>
                                <span
                                  className={`inline-flex items-center gap-1 text-xs truncate max-is-44 ${
                                    item.registrationStatus === 'REJECTED'
                                      ? 'text-error font-medium'
                                      : 'text-textSecondary'
                                  }`}
                                >
                                  <i className='tabler-info-circle text-[14px]' />
                                  {noteText}
                                </span>
                              </Tooltip>
                            )}
                          </div>
                        </div>
                      </div>
                    </Grid>

                    {/* Tengah: Timeline Horizontal Nyambung */}
                    <Grid size={{ xs: 12, lg: 4 }}>
                      <div className='reg-timeline'>
                        {steps.map((step, idx) => (
                          <div
                            key={idx}
                            className='reg-timeline-node'
                            data-connector={step.connectorToNext ?? 'none'}
                          >
                            <span className='reg-node-circle' data-state={step.state}>
                              <i className={step.icon} />
                            </span>
                            <Typography variant='caption' className='font-semibold leading-tight block truncate max-w-full'>
                              {step.title}
                            </Typography>
                            <Typography
                              variant='caption'
                              color='text.secondary'
                              className='text-[11px] leading-tight block truncate max-w-full'
                            >
                              {step.sub}
                            </Typography>
                          </div>
                        ))}
                      </div>
                    </Grid>

                    {/* Kanan: Chip Status + Icon Actions */}
                    <Grid size={{ xs: 12, lg: 3 }}>
                      <div className='flex items-center justify-between lg:justify-end gap-1.5'>
                        <Chip
                          size='small'
                          variant='tonal'
                          color={meta.color}
                          icon={<i className={`${meta.icon} text-[15px]`} />}
                          label={meta.label}
                        />

                        <div className='flex items-center'>
                          {item.registrationStatus === 'APPROVED' && (
                            <Tooltip title='Masuk Kelas'>
                              <IconButton
                                component={Link}
                                href={`/participant/trainings/${item.trainingId}/learning`}
                                size='small'
                                color='primary'
                              >
                                <i className='tabler-door-enter text-[19px]' />
                              </IconButton>
                            </Tooltip>
                          )}

                          <Tooltip title='Detail Pelatih, Berkas & Riwayat'>
                            <IconButton
                              size='small'
                              color='secondary'
                              onClick={() => setSelectedReg(item)}
                            >
                              <i className='tabler-history text-[19px]' />
                            </IconButton>
                          </Tooltip>

                          {canCancel && (
                            <Tooltip title='Batalkan Pengajuan'>
                              <span>
                                <IconButton
                                  size='small'
                                  color='error'
                                  disabled={cancellingId === item.id}
                                  onClick={() => cancelRegistration(item.id)}
                                >
                                  {cancellingId === item.id ? (
                                    <CircularProgress size={16} color='error' />
                                  ) : (
                                    <i className='tabler-circle-x text-[19px]' />
                                  )}
                                </IconButton>
                              </span>
                            </Tooltip>
                          )}
                        </div>
                      </div>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>
          )
        })
      )}

      {/* Drawer Detail Pelatih, Berkas & Riwayat */}
      <Drawer
        anchor='right'
        open={Boolean(activeDetail)}
        onClose={() => setSelectedReg(null)}
        PaperProps={{ sx: { width: { xs: '100%', sm: 430 } } }}
      >
        {activeDetail && (
          <Box className='flex flex-col h-full p-5 gap-4 overflow-y-auto'>
            <div className='flex items-start justify-between gap-2'>
              <div>
                <Typography variant='caption' color='text.secondary'>
                  {activeDetail.registrationCode} • {activeDetail.trainingCode}
                </Typography>
                <Typography variant='h6' className='font-semibold'>
                  {activeDetail.trainingTitle}
                </Typography>
              </div>
              <IconButton size='small' onClick={() => setSelectedReg(null)}>
                <i className='tabler-x' />
              </IconButton>
            </div>

            {activeDetail.shortDescription && (
              <Typography variant='body2' color='text.secondary'>
                {activeDetail.shortDescription}
              </Typography>
            )}

            <div className='flex flex-wrap items-center gap-2'>
              <Chip
                size='small'
                variant='tonal'
                color={statusMeta[activeDetail.registrationStatus].color}
                label={statusMeta[activeDetail.registrationStatus].label}
              />
              {activeDetail.batchLabel && (
                <Chip size='small' variant='outlined' label={activeDetail.batchLabel} />
              )}
              <Chip size='small' variant='outlined' label={activeDetail.method} />
            </div>

            {activeDetail.rejectionReason && (
              <Alert severity='error' className='py-2'>
                <Typography variant='body2'>{activeDetail.rejectionReason}</Typography>
              </Alert>
            )}

            {activeDetail.adminNotes && (
              <Alert severity='info' className='py-2'>
                <Typography variant='body2'>{activeDetail.adminNotes}</Typography>
              </Alert>
            )}

            <Divider />

            {/* Daftar Pelatih */}
            <div className='flex flex-col gap-2.5'>
              <Typography variant='subtitle2' className='font-semibold'>
                Pelatih / Instruktur ({activeDetail.instructors.length})
              </Typography>

              {activeDetail.instructors.length === 0 ? (
                <Typography variant='body2' color='text.secondary'>
                  Belum ada instruktur yang ditugaskan.
                </Typography>
              ) : (
                activeDetail.instructors.map(inst => (
                  <div
                    key={inst.id}
                    className='p-2.5 rounded-lg border border-divider flex items-center gap-3'
                  >
                    <CustomAvatar
                      src={inst.avatarUrl ?? undefined}
                      skin='light'
                      size={36}
                      color='primary'
                      className='text-xs font-semibold'
                    >
                      {!inst.avatarUrl && getInitials(inst.fullName)}
                    </CustomAvatar>
                    <div className='min-w-0 flex-1'>
                      <div className='flex items-center gap-1.5'>
                        <Typography variant='body2' className='font-semibold truncate'>
                          {inst.fullName}
                        </Typography>
                        {inst.isLead && (
                          <Chip size='small' variant='tonal' color='primary' label='Utama' />
                        )}
                      </div>
                      <Typography variant='caption' color='text.secondary' className='block truncate'>
                        {inst.specialization || inst.trainerCode || 'Instruktur Pelatihan'}
                      </Typography>
                    </div>
                  </div>
                ))
              )}
            </div>

            <Divider />

            {/* Berkas */}
            <div className='flex flex-col gap-2.5'>
              <Typography variant='subtitle2' className='font-semibold'>
                Berkas Pendaftaran ({activeDetail.documents.length})
              </Typography>

              {activeDetail.documents.length === 0 ? (
                <Typography variant='body2' color='text.secondary'>
                  Tidak ada berkas terlampir.
                </Typography>
              ) : (
                activeDetail.documents.map(doc => {
                  const dMeta = docStatusMeta[doc.verificationStatus]
                  return (
                    <div
                      key={doc.id}
                      className='p-2.5 rounded-lg border border-divider flex items-center justify-between gap-2'
                    >
                      <div className='min-w-0'>
                        <Typography variant='body2' className='font-medium truncate'>
                          {doc.documentName}
                        </Typography>
                        <Typography variant='caption' color='text.secondary' className='truncate block'>
                          {doc.fileName}
                        </Typography>
                      </div>
                      <Chip size='small' variant='tonal' color={dMeta.color} label={dMeta.label} />
                    </div>
                  )
                })
              )}
            </div>

            <Divider />

            {/* Riwayat Status */}
            <div className='flex flex-col gap-3'>
              <Typography variant='subtitle2' className='font-semibold'>
                Riwayat Status
              </Typography>

              {activeDetail.history.length === 0 ? (
                <Typography variant='body2' color='text.secondary'>
                  Belum ada riwayat status.
                </Typography>
              ) : (
                activeDetail.history.map(h => (
                  <div key={h.id} className='reg-drawer-step flex flex-col gap-0.5'>
                    <div className='flex items-center justify-between gap-2'>
                      <Typography variant='caption' className='font-semibold' color='primary.main'>
                        {h.newStatus ?? h.action}
                      </Typography>
                      <Typography variant='caption' color='text.secondary' className='text-[11px]'>
                        {new Date(h.changedAt).toLocaleString('id-ID', {
                          dateStyle: 'medium',
                          timeStyle: 'short'
                        })}
                      </Typography>
                    </div>
                    <Typography variant='body2'>{h.description}</Typography>
                    <Typography variant='caption' color='text.secondary'>
                      {h.changedByName}
                    </Typography>
                  </div>
                ))
              )}
            </div>
          </Box>
        )}
      </Drawer>
    </Grid>
  )
}

export default ParticipantRegistrationsView
