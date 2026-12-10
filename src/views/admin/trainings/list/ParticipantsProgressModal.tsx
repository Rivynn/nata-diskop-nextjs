'use client'

import { useCallback, useEffect, useState } from 'react'

import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Button from '@mui/material/Button'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import Switch from '@mui/material/Switch'
import Chip from '@mui/material/Chip'
import LinearProgress from '@mui/material/LinearProgress'
import Alert from '@mui/material/Alert'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'

import type { TrainingRecord } from '@/types/admin/trainingTypes'

export type ParticipantProgressRow = {
  id: string
  userId: string
  fullName: string
  email: string
  phone?: string | null
  occupation?: string | null
  organization?: string | null
  attendanceStatus: 'REGISTERED' | 'ATTENDED' | 'ABSENT'
  progress: number
  certificateIssued: boolean
  joinedAt?: string | null
}

type Props = {
  open: boolean
  training: TrainingRecord | null
  initialTab?: 'attendance' | 'progress'
  onClose: () => void
  onUpdated?: () => void | Promise<void>
}

const ParticipantsProgressModal = ({
                                     open,
                                     training,
                                     initialTab = 'attendance',
                                     onClose,
                                     onUpdated
                                   }: Props) => {
  const [tab, setTab] = useState<'attendance' | 'progress'>(initialTab)
  const [rows, setRows] = useState<ParticipantProgressRow[]>([])
  const [loading, setLoading] = useState(false)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  useEffect(() => {
    setTab(initialTab)
  }, [initialTab, open])

  const loadParticipants = useCallback(async () => {
    if (!training?.id) return

    setLoading(true)
    setError(null)
    setSuccessMsg(null)

    try {
      const res = await fetch(
        `/api/admin/trainings/${training.id}/participants`,
        { cache: 'no-store' }
      )
      const json = await res.json().catch(() => ({}))

      if (!res.ok || json?.success === false) {
        throw new Error(json?.message || 'Gagal memuat daftar peserta.')
      }

      setRows(Array.isArray(json.data) ? json.data : [])
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat daftar peserta.'
      )
    } finally {
      setLoading(false)
    }
  }, [training?.id])

  useEffect(() => {
    if (open && training?.id) {
      loadParticipants()
    } else if (!open) {
      setRows([])
      setError(null)
      setSuccessMsg(null)
    }
  }, [open, training?.id, loadParticipants])

  const updateLocalRow = (
    id: string,
    patch: Partial<ParticipantProgressRow>
  ) => {
    setRows(prev =>
      prev.map(row => (row.id === id ? { ...row, ...patch } : row))
    )
  }

  const handleSaveRow = async (row: ParticipantProgressRow) => {
    if (!training?.id) return

    setSavingId(row.id)
    setError(null)
    setSuccessMsg(null)

    try {
      const res = await fetch(
        `/api/admin/trainings/${training.id}/participants`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            participantId: row.id,
            attendanceStatus: row.attendanceStatus,
            progress: Math.max(0, Math.min(100, Number(row.progress) || 0)),
            certificateIssued: Boolean(row.certificateIssued)
          })
        }
      )
      const json = await res.json().catch(() => ({}))

      if (!res.ok || json?.success === false) {
        throw new Error(
          json?.message || 'Gagal menyimpan perubahan peserta.'
        )
      }

      setSuccessMsg(
        `Data ${row.fullName} berhasil disimpan.`
      )

      if (onUpdated) {
        await onUpdated()
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan perubahan peserta.'
      )
    } finally {
      setSavingId(null)
    }
  }

  const handleMarkAllAttended = async () => {
    if (!training?.id || rows.length === 0) return

    setLoading(true)
    setError(null)
    setSuccessMsg(null)

    try {
      for (const row of rows) {
        const nextRow: ParticipantProgressRow = {
          ...row,
          attendanceStatus: 'ATTENDED',
          progress: Math.max(row.progress, 100)
        }
        const res = await fetch(
          `/api/admin/trainings/${training.id}/participants`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              participantId: nextRow.id,
              attendanceStatus: nextRow.attendanceStatus,
              progress: nextRow.progress,
              certificateIssued: nextRow.certificateIssued
            })
          }
        )
        const json = await res.json().catch(() => ({}))
        if (!res.ok || json?.success === false) {
          throw new Error(json?.message || 'Gagal memperbarui absensi massal.')
        }
      }

      await loadParticipants()
      setSuccessMsg('Semua peserta ditandai Hadir.')
      if (onUpdated) {
        await onUpdated()
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memperbarui absensi massal.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={loading || Boolean(savingId) ? undefined : onClose}
      maxWidth='md'
      fullWidth
    >
      <DialogTitle className='flex items-center justify-between gap-2'>
        <div>
          <Typography variant='h6'>
            Peserta, Absensi, Progres & Sertifikat
          </Typography>
          {training && (
            <Typography variant='caption' color='text.secondary'>
              {training.code} – {training.title}
            </Typography>
          )}
        </div>
        <IconButton
          size='small'
          onClick={onClose}
          disabled={loading || Boolean(savingId)}
        >
          <i className='tabler-x' />
        </IconButton>
      </DialogTitle>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 3 }}>
        <Tabs
          value={tab}
          onChange={(_, nextVal) =>
            setTab(nextVal as 'attendance' | 'progress')
          }
        >
          <Tab value='attendance' label='Kelola Peserta & Absensi' />
          <Tab value='progress' label='Progres & Sertifikat' />
        </Tabs>
      </Box>

      <DialogContent dividers className='flex flex-col gap-4'>
        {(loading || Boolean(savingId)) && <LinearProgress />}

        {error && <Alert severity='error'>{error}</Alert>}
        {successMsg && <Alert severity='success'>{successMsg}</Alert>}

        {tab === 'attendance' && (
          <div className='flex items-center justify-between gap-2'>
            <Typography variant='body2' color='text.secondary'>
              Total peserta: <b>{rows.length}</b>
            </Typography>
            <Button
              size='small'
              variant='tonal'
              startIcon={<i className='tabler-checks' />}
              onClick={handleMarkAllAttended}
              disabled={loading || Boolean(savingId) || rows.length === 0}
            >
              Tandai Semua Hadir
            </Button>
          </div>
        )}

        <TableContainer>
          <Table size='small'>
            <TableHead>
              <TableRow>
                <TableCell>Peserta</TableCell>
                {tab === 'attendance' ? (
                  <>
                    <TableCell>Status Absensi</TableCell>
                    <TableCell>Progres</TableCell>
                  </>
                ) : (
                  <>
                    <TableCell width={140}>Progres (%)</TableCell>
                    <TableCell width={160}>Sertifikat</TableCell>
                  </>
                )}
                <TableCell align='right'>Aksi</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {rows.length > 0 ? (
                rows.map(row => (
                  <TableRow key={row.id} hover>
                    <TableCell>
                      <Typography variant='body2' fontWeight={600}>
                        {row.fullName}
                      </Typography>
                      <Typography variant='caption' color='text.secondary'>
                        {row.email}
                        {row.organization ? ` • ${row.organization}` : ''}
                      </Typography>
                    </TableCell>

                    {tab === 'attendance' ? (
                      <>
                        <TableCell>
                          <Select
                            size='small'
                            value={row.attendanceStatus}
                            disabled={loading || savingId === row.id}
                            onChange={e =>
                              updateLocalRow(row.id, {
                                attendanceStatus: e.target.value as
                                  | 'REGISTERED'
                                  | 'ATTENDED'
                                  | 'ABSENT'
                              })
                            }
                          >
                            <MenuItem value='REGISTERED'>Terdaftar</MenuItem>
                            <MenuItem value='ATTENDED'>Hadir</MenuItem>
                            <MenuItem value='ABSENT'>Tidak Hadir</MenuItem>
                          </Select>
                        </TableCell>
                        <TableCell width={150}>
                          <div className='flex items-center gap-2'>
                            <LinearProgress
                              variant='determinate'
                              value={row.progress}
                              className='h-2 flex-1 rounded'
                            />
                            <Typography variant='caption' fontWeight={600}>
                              {row.progress}%
                            </Typography>
                          </div>
                        </TableCell>
                      </>
                    ) : (
                      <>
                        <TableCell>
                          <TextField
                            type='number'
                            size='small'
                            inputProps={{ min: 0, max: 100 }}
                            value={row.progress}
                            disabled={loading || savingId === row.id}
                            onChange={e =>
                              updateLocalRow(row.id, {
                                progress: Math.max(
                                  0,
                                  Math.min(100, Number(e.target.value) || 0)
                                )
                              })
                            }
                            sx={{ width: 90 }}
                          />
                        </TableCell>
                        <TableCell>
                          <div className='flex items-center gap-1'>
                            <Switch
                              size='small'
                              checked={row.certificateIssued}
                              disabled={loading || savingId === row.id}
                              onChange={e =>
                                updateLocalRow(row.id, {
                                  certificateIssued: e.target.checked
                                })
                              }
                            />
                            <Chip
                              size='small'
                              variant='tonal'
                              color={
                                row.certificateIssued ? 'success' : 'secondary'
                              }
                              label={
                                row.certificateIssued
                                  ? 'Terbit'
                                  : 'Belum terbit'
                              }
                            />
                          </div>
                        </TableCell>
                      </>
                    )}

                    <TableCell align='right'>
                      <Button
                        size='small'
                        variant='contained'
                        disabled={loading || savingId === row.id}
                        onClick={() => handleSaveRow(row)}
                      >
                        {savingId === row.id ? 'Menyimpan...' : 'Simpan'}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} align='center' className='py-8'>
                    <Typography variant='body2' color='text.secondary'>
                      {loading
                        ? 'Memuat data peserta...'
                        : 'Belum ada peserta terdaftar pada program ini.'}
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </DialogContent>

      <DialogActions>
        <Button
          onClick={onClose}
          color='secondary'
          disabled={loading || Boolean(savingId)}
        >
          Tutup
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ParticipantsProgressModal
