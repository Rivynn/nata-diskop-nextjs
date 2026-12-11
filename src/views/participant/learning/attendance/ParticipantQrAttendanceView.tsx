'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'
import CustomTextField from '@core/components/mui/TextField'
import type { ParticipantAttendancePageDTO } from '@/services/participant/participantAttendance.service'

type Props = {
  trainingId: string
}

type BarcodeDetectorLike = {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>
}

function extractAttendanceCode(rawValue: string): string {
  const trimmed = rawValue.trim()
  if (!trimmed) return ''

  // 1. JSON payload {"code": "S1-XXXX"}
  if (trimmed.startsWith('{')) {
    try {
      const obj = JSON.parse(trimmed) as { code?: string; attendanceCode?: string }
      const candidate = obj.code || obj.attendanceCode
      if (typeof candidate === 'string' && candidate.trim()) {
        return candidate.trim().toUpperCase()
      }
    } catch {
      // Abaikan JSON tidak valid
    }
  }

  // 2. URL dengan ?code=...
  if (/^https?:\/\//i.test(trimmed) || trimmed.includes('?code=')) {
    try {
      const urlObj = new URL(trimmed, 'http://localhost')
      const codeParam = urlObj.searchParams.get('code')
      if (codeParam?.trim()) {
        return codeParam.trim().toUpperCase()
      }
    } catch {
      const match = trimmed.match(/[?&]code=([^&#]+)/i)
      if (match?.[1]) return decodeURIComponent(match[1]).trim().toUpperCase()
    }
  }

  // 3. Langsung kode mentah
  return trimmed.toUpperCase()
}

export default function ParticipantQrAttendanceView({ trainingId }: Props) {
  const searchParams = useSearchParams()
  const urlCode = searchParams.get('code')

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const submitLockRef = useRef(false)
  const autoSubmittedUrlRef = useRef(false)

  const [loading, setLoading] = useState(true)
  const [unauthorized, setUnauthorized] = useState(false)
  const [attendance, setAttendance] = useState<ParticipantAttendancePageDTO | null>(null)
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment')
  const [cameraReady, setCameraReady] = useState(false)
  const [detectorSupported, setDetectorSupported] = useState(true)
  const [scanningText, setScanningText] = useState('Menyiapkan kamera QR...')
  const [manualCode, setManualCode] = useState(() =>
    urlCode ? extractAttendanceCode(urlCode) : ''
  )
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{ severity: 'success' | 'error' | 'info'; text: string } | null>(
    null
  )

  const backHref = `/participant/trainings/${trainingId}/learning/attendance`

  const stopCamera = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
    setCameraReady(false)
  }, [])

  const submitCode = useCallback(
    async (rawCode: string) => {
      const cleanCode = extractAttendanceCode(rawCode)
      if (!cleanCode || submitLockRef.current) return

      submitLockRef.current = true
      setSubmitting(true)
      setFeedback(null)

      try {
        const res = await fetch(
          `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/attendance`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ code: cleanCode })
          }
        )

        const json = await res.json().catch(() => null)
        if (res.status === 401) {
          setUnauthorized(true)
          throw new Error('Silakan masuk sebagai peserta terlebih dahulu untuk mencatat kehadiran.')
        }
        if (!res.ok || !json?.success) {
          throw new Error(json?.message || 'Kode QR absensi tidak valid.')
        }

        stopCamera()
        setFeedback({
          severity: 'success',
          text: json.message || `Absensi berhasil tercatat (${cleanCode}).`
        })
        setAttendance(prev =>
          prev
            ? {
                ...prev,
                myAttendance: {
                  status: 'PRESENT',
                  method: 'QR_CODE',
                  checkInAt: json.data?.checkInAt || new Date().toISOString(),
                  notes: `Check-in via QR (${cleanCode})`
                }
              }
            : prev
        )
      } catch (err) {
        setFeedback({
          severity: 'error',
          text: err instanceof Error ? err.message : 'Gagal memproses kode QR.'
        })
        submitLockRef.current = false
      } finally {
        setSubmitting(false)
      }
    },
    [stopCamera, trainingId]
  )

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      stopCamera()
      setCameraReady(false)

      const winAny = window as unknown as {
        BarcodeDetector?: new (opts?: { formats?: string[] }) => BarcodeDetectorLike
      }

      if (!winAny.BarcodeDetector) {
        setDetectorSupported(false)
        setScanningText('Browser ini belum mendukung pemindai QR kamera otomatis. Gunakan input kode di samping.')
        return
      }

      setDetectorSupported(true)
      const detector = new winAny.BarcodeDetector({ formats: ['qr_code'] })

      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Browser tidak mendukung akses kamera.')
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: mode, width: { ideal: 960 }, height: { ideal: 720 } },
          audio: false
        })
        streamRef.current = stream

        await new Promise(r => setTimeout(r, 80))
        const video = videoRef.current
        if (!video) throw new Error('Elemen kamera belum siap.')

        video.srcObject = stream
        await new Promise<void>(resolve => {
          if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
            resolve()
            return
          }
          video.onloadedmetadata = () => resolve()
        })
        await video.play()
        setCameraReady(true)
        setScanningText('Arahkan kamera ke QR Code yang ditampilkan pelatih...')

        timerRef.current = setInterval(async () => {
          if (submitLockRef.current) return
          const vid = videoRef.current
          if (!vid || vid.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return

          try {
            const codes = await detector.detect(vid)
            const firstRaw = codes.find(c => c.rawValue)?.rawValue
            if (firstRaw) {
              setScanningText(`QR terdeteksi! Memverifikasi kode...`)
              await submitCode(firstRaw)
            }
          } catch {
            // Abaikan error deteksi frame tunggal
          }
        }, 250)
      } catch (err) {
        setScanningText(
          err instanceof Error
            ? err.message
            : 'Kamera tidak dapat diakses. Gunakan upload foto QR atau input kode manual.'
        )
      }
    },
    [stopCamera, submitCode]
  )

  const handleUploadQrImage = async (file: File | undefined) => {
    if (!file) return
    const winAny = window as unknown as {
      BarcodeDetector?: new (opts?: { formats?: string[] }) => BarcodeDetectorLike
    }
    if (!winAny.BarcodeDetector) {
      setFeedback({
        severity: 'info',
        text: 'Browser tidak mendukung pembacaan gambar QR otomatis. Silakan ketik kode absensi secara manual.'
      })
      return
    }

    try {
      const detector = new winAny.BarcodeDetector({ formats: ['qr_code'] })
      const bitmap = await createImageBitmap(file)
      const codes = await detector.detect(bitmap)
      const raw = codes.find(c => c.rawValue)?.rawValue
      if (!raw) {
        setFeedback({
          severity: 'error',
          text: 'QR Code tidak ditemukan pada gambar tersebut.'
        })
        return
      }
      await submitCode(raw)
    } catch {
      setFeedback({
        severity: 'error',
        text: 'Gagal membaca QR Code dari gambar.'
      })
    }
  }

  useEffect(() => {
    let active = true

    const init = async () => {
      setLoading(true)
      try {
        const res = await fetch(
          `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/attendance`,
          { cache: 'no-store', credentials: 'include' }
        )
        const json = await res.json().catch(() => null)
        if (!active) return
        if (res.status === 401) {
          setUnauthorized(true)
          setLoading(false)
          return
        }
        const data = (json?.data ?? null) as ParticipantAttendancePageDTO | null
        setAttendance(data)
        setLoading(false)

        const sessionOpen = Boolean(data?.activeSession?.isAttendanceWindowOpen)
        const alreadyIn =
          data?.myAttendance?.status === 'PRESENT' ||
          data?.myAttendance?.status === 'LATE'

        if (sessionOpen && !alreadyIn) {
          if (urlCode && !autoSubmittedUrlRef.current) {
            autoSubmittedUrlRef.current = true
            setManualCode(extractAttendanceCode(urlCode))
            void submitCode(urlCode)
          } else {
            void startCamera(facingMode)
          }
        }
      } catch {
        if (active) setLoading(false)
      }
    }

    void init()
    return () => {
      active = false
      stopCamera()
    }
  }, [facingMode, startCamera, stopCamera, submitCode, trainingId, urlCode])

  if (loading) {
    return <Skeleton variant='rounded' height={440} />
  }

  if (unauthorized) {
    return (
      <Alert
        severity='info'
        action={
          <Button component={Link} href='/auth/login' color='inherit' size='small' variant='outlined'>
            Masuk untuk Absen
          </Button>
        }
      >
        Sesi login peserta belum aktif. Silakan masuk terlebih dahulu agar kehadiran QR dapat tercatat atas nama Anda.
      </Alert>
    )
  }

  const session = attendance?.activeSession
  const sessionOpen = Boolean(session?.isAttendanceWindowOpen)
  const alreadyCheckedIn =
    attendance?.myAttendance?.status === 'PRESENT' ||
    attendance?.myAttendance?.status === 'LATE'

  return (
    <Grid container spacing={6}>
      <Grid size={{ xs: 12 }}>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <Typography variant='h4' fontWeight={700}>
              Absensi Scan QR Code
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              {attendance?.training.title || 'Pelatihan'}
              {session ? ` • Sesi ${session.sessionNumber}: ${session.title}` : ''}
            </Typography>
          </div>

          <Button
            component={Link}
            href={backHref}
            variant='tonal'
            color='secondary'
            startIcon={<i className='tabler-arrow-left' />}
          >
            Kembali ke Absensi
          </Button>
        </div>
      </Grid>

      {feedback && (
        <Grid size={{ xs: 12 }}>
          <Alert severity={feedback.severity}>{feedback.text}</Alert>
        </Grid>
      )}

      {!sessionOpen ? (
        <Grid size={{ xs: 12 }}>
          <Alert
            severity='warning'
            action={
              <Button component={Link} href={backHref} color='inherit' size='small'>
                Kembali
              </Button>
            }
          >
            Belum ada sesi absensi yang sedang dibuka oleh pelatih saat ini.
          </Alert>
        </Grid>
      ) : alreadyCheckedIn ? (
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardContent className='flex flex-col items-center text-center gap-4 py-12'>
              <CustomAvatar variant='rounded' skin='light' color='success' size={64}>
                <i className='tabler-circle-check text-3xl' />
              </CustomAvatar>
              <div>
                <Typography variant='h5' fontWeight={700}>
                  Kehadiran Sudah Tercatat!
                </Typography>
                <Typography variant='body2' color='text.secondary' className='mt-1'>
                  Absensi kamu pada Sesi {session?.sessionNumber} ({session?.title}) telah
                  terkonfirmasi via QR / Kode.
                </Typography>
              </div>
              <Button component={Link} href={backHref} variant='contained' color='success'>
                Lihat Rekap Kehadiran
              </Button>
            </CardContent>
          </Card>
        </Grid>
      ) : (
        <>
          <Grid size={{ xs: 12, lg: 7 }}>
            <Card>
              <CardHeader
                title='Pemindai Kamera QR'
                subheader={scanningText}
                action={
                  detectorSupported && (
                    <Button
                      size='small'
                      variant='tonal'
                      startIcon={<i className='tabler-camera-rotate' />}
                      onClick={() =>
                        setFacingMode(prev => (prev === 'environment' ? 'user' : 'environment'))
                      }
                    >
                      {facingMode === 'environment' ? 'Kamera Depan' : 'Kamera Belakang'}
                    </Button>
                  )
                }
              />
              <Divider />
              <CardContent>
                <div className='relative overflow-hidden rounded-lg bg-black aspect-[4/3]'>
                  <video
                    ref={videoRef}
                    muted
                    playsInline
                    className='is-full bs-full object-cover'
                  />

                  {cameraReady && (
                    <div className='pointer-events-none absolute inset-0 flex items-center justify-center'>
                      <div className='bs-52 is-52 rounded-2xl border-2 border-primary shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]' />
                    </div>
                  )}

                  {(!cameraReady || submitting) && (
                    <div className='absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70 text-white px-6 text-center'>
                      {submitting && <CircularProgress color='success' />}
                      <i className='tabler-qrcode text-4xl opacity-80' />
                      <Typography variant='body2' color='inherit'>
                        {submitting ? 'Memverifikasi kode absensi...' : scanningText}
                      </Typography>
                    </div>
                  )}
                </div>

                <div className='flex flex-wrap items-center justify-between gap-3 pt-4'>
                  <Button
                    component='label'
                    variant='tonal'
                    color='info'
                    startIcon={<i className='tabler-photo-scan' />}
                  >
                    Scan dari Gambar QR
                    <input
                      hidden
                      type='file'
                      accept='image/*'
                      onChange={e => void handleUploadQrImage(e.target.files?.[0])}
                    />
                  </Button>

                  <Chip
                    size='small'
                    variant='tonal'
                    color={cameraReady ? 'success' : 'secondary'}
                    label={cameraReady ? 'Pemindai Aktif' : 'Mode Manual Tersedia'}
                  />
                </div>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, lg: 5 }}>
            <Card className='bs-full'>
              <CardHeader
                title='Input Kode Absensi Cepat'
                subheader='Jika kamera tidak tersedia, ketik kode sesi yang tampil di layar pelatih'
              />
              <Divider />
              <CardContent>
                <form
                  onSubmit={e => {
                    e.preventDefault()
                    void submitCode(manualCode)
                  }}
                  className='flex flex-col gap-4'
                >
                  <CustomTextField
                    fullWidth
                    label='Kode Absensi Sesi'
                    placeholder='Contoh: S1-AB12CD'
                    value={manualCode}
                    onChange={e => setManualCode(e.target.value.toUpperCase())}
                    disabled={submitting}
                  />
                  <Button
                    type='submit'
                    variant='contained'
                    color='success'
                    disabled={submitting || !manualCode.trim()}
                    startIcon={<i className='tabler-check' />}
                  >
                    {submitting ? 'Memverifikasi...' : 'Kirim Kode Absensi'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </Grid>
        </>
      )}
    </Grid>
  )
}
