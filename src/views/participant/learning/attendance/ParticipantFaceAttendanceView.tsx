'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import Link from 'next/link'

import * as faceapi from 'face-api.js'

import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import LinearProgress from '@mui/material/LinearProgress'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'

import { detectAccurateFace, detectFace, loadFaceModels } from '@/libs/face/face-api'
import { findBestMatch } from '@/libs/face/matching'
import type { FaceBiometricStatusDTO } from '@/services/participant/faceBiometric.service'
import type { ParticipantAttendancePageDTO } from '@/services/participant/participantAttendance.service'

type Props = {
  trainingId: string
}

type FaceAttendancePhase =
  | 'loading'
  | 'scanning'
  | 'verifying'
  | 'matched'
  | 'not-matched'
  | 'error'

const REQUIRED_CONSECUTIVE_MATCHES = 3
const DETECTION_INTERVAL_MS = 160

export default function ParticipantFaceAttendanceView({ trainingId }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const detectingRef = useRef(false)
  const submitLockRef = useRef(false)
  const consecutiveRef = useRef(0)

  const [loading, setLoading] = useState(true)
  const [biometric, setBiometric] = useState<FaceBiometricStatusDTO | null>(null)
  const [attendance, setAttendance] = useState<ParticipantAttendancePageDTO | null>(null)
  const [phase, setPhase] = useState<FaceAttendancePhase>('loading')
  const [faceDetected, setFaceDetected] = useState(false)
  const [confidence, setConfidence] = useState(0)
  const [matchStreak, setMatchStreak] = useState(0)
  const [errorMessage, setErrorMessage] = useState('')
  const [resultInfo, setResultInfo] = useState<{
    checkInAt: string
    confidence: number
  } | null>(null)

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
  }, [])

  const submitFaceCheckIn = useCallback(
    async (probeDescriptors: number[][]) => {
      if (submitLockRef.current) return
      submitLockRef.current = true
      setPhase('verifying')

      try {
        const res = await fetch(
          `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/attendance/face`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ descriptors: probeDescriptors })
          }
        )
        const json = await res.json().catch(() => null)
        if (!res.ok || !json?.success) {
          consecutiveRef.current = 0
          setMatchStreak(0)
          setPhase('not-matched')
          setErrorMessage(json?.message || 'Wajah tidak cocok. Silakan coba lagi.')
          submitLockRef.current = false
          return
        }

        stopCamera()
        setPhase('matched')
        setResultInfo({
          checkInAt: json.data?.checkInAt || new Date().toISOString(),
          confidence: json.data?.confidence ?? confidence
        })
      } catch (err) {
        consecutiveRef.current = 0
        setMatchStreak(0)
        setPhase('error')
        setErrorMessage(err instanceof Error ? err.message : 'Gagal mengirim absensi wajah.')
        submitLockRef.current = false
      }
    },
    [confidence, stopCamera, trainingId]
  )

  const startScanner = useCallback(
    async (registeredDescriptors: number[][]) => {
      stopCamera()
      submitLockRef.current = false
      consecutiveRef.current = 0
      setMatchStreak(0)
      setErrorMessage('')
      setPhase('loading')

      try {
        await loadFaceModels()
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Browser tidak mendukung kamera.')
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 } },
          audio: false
        })
        streamRef.current = stream

        await new Promise(r => setTimeout(r, 80))
        const video = videoRef.current
        if (!video) throw new Error('Elemen kamera tidak tersedia.')

        video.srcObject = stream
        await new Promise<void>(resolve => {
          if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
            resolve()
            return
          }
          video.onloadedmetadata = () => resolve()
        })
        await video.play()

        if (canvasRef.current && video.videoWidth > 0) {
          canvasRef.current.width = video.videoWidth
          canvasRef.current.height = video.videoHeight
        }

        setPhase('scanning')

        timerRef.current = setInterval(async () => {
          if (detectingRef.current || submitLockRef.current) return
          const vid = videoRef.current
          const canvas = canvasRef.current
          if (!vid || vid.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return

          detectingRef.current = true
          try {
            const det = await detectFace(vid)
            const ctx = canvas?.getContext('2d')
            if (ctx && canvas) {
              ctx.clearRect(0, 0, canvas.width, canvas.height)
            }

            if (!det) {
              setFaceDetected(false)
              setConfidence(0)
              consecutiveRef.current = 0
              setMatchStreak(0)
              return
            }

            setFaceDetected(true)
            const match = findBestMatch(det.descriptor, registeredDescriptors)
            setConfidence(Math.round(match.confidence))

            if (ctx && canvas) {
              const resized = faceapi.resizeResults(det, {
                width: vid.videoWidth,
                height: vid.videoHeight
              })
              const b = resized.detection.box
              ctx.strokeStyle = match.matched ? '#10b981' : '#f59e0b'
              ctx.lineWidth = 3
              ctx.strokeRect(b.x, b.y, b.width, b.height)
            }

            if (match.matched) {
              consecutiveRef.current += 1
              setMatchStreak(
                Math.min(100, Math.round((consecutiveRef.current / REQUIRED_CONSECUTIVE_MATCHES) * 100))
              )

              if (consecutiveRef.current >= REQUIRED_CONSECUTIVE_MATCHES) {
                // Ambil 2 frame SSD berakurasi tinggi + frame terkini untuk verifikasi server-side
                const probes: number[][] = [Array.from(det.descriptor)]
                const acc = await detectAccurateFace(vid)
                if (acc?.descriptor) {
                  probes.push(Array.from(acc.descriptor))
                }
                await submitFaceCheckIn(probes)
              }
            } else {
              consecutiveRef.current = 0
              setMatchStreak(0)
            }
          } finally {
            detectingRef.current = false
          }
        }, DETECTION_INTERVAL_MS)
      } catch (err) {
        stopCamera()
        setPhase('error')
        setErrorMessage(
          err instanceof Error ? err.message : 'Gagal memulai pemindai wajah.'
        )
      }
    },
    [stopCamera, submitFaceCheckIn]
  )

  useEffect(() => {
    let active = true

    const init = async () => {
      setLoading(true)
      try {
        const [bioRes, attRes] = await Promise.all([
          fetch('/api/participant/face-biometric', { cache: 'no-store', credentials: 'include' }),
          fetch(`/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/attendance`, {
            cache: 'no-store',
            credentials: 'include'
          })
        ])

        const bioJson = await bioRes.json().catch(() => null)
        const attJson = await attRes.json().catch(() => null)

        if (!active) return

        const bioData = (bioJson?.data ?? null) as FaceBiometricStatusDTO | null
        const attData = (attJson?.data ?? null) as ParticipantAttendancePageDTO | null

        setBiometric(bioData)
        setAttendance(attData)
        setLoading(false)

        const sessionOpen = Boolean(attData?.activeSession?.isAttendanceWindowOpen)
        const alreadyIn =
          attData?.myAttendance?.status === 'PRESENT' ||
          attData?.myAttendance?.status === 'LATE'

        if (bioData?.hasRegisteredFace && sessionOpen && !alreadyIn) {
          void startScanner(bioData.descriptors)
        }
      } catch {
        if (active) {
          setLoading(false)
          setPhase('error')
          setErrorMessage('Gagal memuat status absensi wajah.')
        }
      }
    }

    void init()
    return () => {
      active = false
      stopCamera()
    }
  }, [startScanner, stopCamera, trainingId])

  if (loading) {
    return <Skeleton variant='rounded' height={440} />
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
              Absensi Face Recognition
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

      {!biometric?.hasRegisteredFace ? (
        <Grid size={{ xs: 12 }}>
          <Card className='border'>
            <CardContent className='flex flex-col items-center text-center gap-4 py-12'>
              <Avatar
                variant='rounded'
                className='bs-16 is-16'
                sx={{
                  bgcolor: 'var(--mui-palette-warning-lightOpacity)',
                  color: 'var(--mui-palette-warning-main)'
                }}
              >
                <i className='tabler-face-id text-3xl' />
              </Avatar>
              <div className='max-w-[500px]'>
                <Typography variant='h5' fontWeight={700}>
                  Kamu Belum Mendaftarkan Wajah (Opsional)
                </Typography>
                <Typography variant='body2' color='text.secondary' className='mt-2'>
                  Untuk memakai absensi Face Recognition, silakan daftarkan wajah satu kali di
                  menu profil pojok kanan atas, atau gunakan metode absensi kode/QR biasa.
                </Typography>
              </div>
              <div className='flex flex-wrap items-center justify-center gap-3'>
                <Button
                  component={Link}
                  href='/participant/account/settings?tab=faceId'
                  variant='contained'
                  startIcon={<i className='tabler-face-id' />}
                >
                  Daftar Wajah Sekarang
                </Button>
                <Button component={Link} href={backHref} variant='tonal' color='secondary'>
                  Gunakan Kode Absensi
                </Button>
              </div>
            </CardContent>
          </Card>
        </Grid>
      ) : !sessionOpen ? (
        <Grid size={{ xs: 12 }}>
          <Alert
            severity='warning'
            action={
              <Button component={Link} href={backHref} color='inherit' size='small'>
                Kembali
              </Button>
            }
          >
            Saat ini belum ada sesi absensi yang dibuka oleh pelatih.
          </Alert>
        </Grid>
      ) : alreadyCheckedIn || phase === 'matched' ? (
        <Grid size={{ xs: 12 }}>
          <Card className='border'>
            <CardContent className='flex flex-col items-center text-center gap-4 py-12'>
              <Avatar
                variant='rounded'
                className='bs-16 is-16'
                sx={{
                  bgcolor: 'var(--mui-palette-success-lightOpacity)',
                  color: 'var(--mui-palette-success-main)'
                }}
              >
                <i className='tabler-circle-check text-3xl' />
              </Avatar>
              <div>
                <Typography variant='h5' fontWeight={700}>
                  Kehadiran Berhasil Diverifikasi!
                </Typography>
                <Typography variant='body2' color='text.secondary' className='mt-1'>
                  Sesi {session?.sessionNumber} ({session?.title}) telah tercatat hadir
                  {resultInfo ? ` dengan kecocokan wajah ${resultInfo.confidence}%` : ''}.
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
            <Card className='border'>
              <CardContent className='p-4'>
                <div className='relative overflow-hidden rounded-xl bg-black aspect-[4/3]'>
                  <video
                    ref={videoRef}
                    muted
                    playsInline
                    className='is-full bs-full object-cover scale-x-[-1]'
                  />
                  <canvas
                    ref={canvasRef}
                    className='pointer-events-none absolute inset-0 is-full bs-full scale-x-[-1]'
                  />

                  {(phase === 'loading' || phase === 'verifying') && (
                    <div className='absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/75 text-white'>
                      <CircularProgress color={phase === 'verifying' ? 'success' : 'inherit'} />
                      <Typography variant='body2' color='inherit'>
                        {phase === 'verifying'
                          ? 'Memverifikasi biometrik dengan server...'
                          : 'Memuat AI Face Recognition & kamera...'}
                      </Typography>
                    </div>
                  )}

                  <div className='absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 rounded-lg bg-black/65 px-3 py-2 text-white backdrop-blur-sm'>
                    <span className='text-xs font-medium'>
                      {faceDetected
                        ? `Wajah terdeteksi • Kecocokan: ${confidence}%`
                        : 'Arahkan wajah ke kamera dengan pencahayaan cukup'}
                    </span>
                    <Chip
                      size='small'
                      color={matchStreak >= 100 ? 'success' : 'info'}
                      label={`Stabilitas ${matchStreak}%`}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, lg: 5 }}>
            <Card className='border bs-full'>
              <CardContent className='flex flex-col gap-4 p-6'>
                <Typography variant='h6' fontWeight={700}>
                  Verifikasi Kehadiran Otomatis
                </Typography>
                <Typography variant='body2' color='text.secondary'>
                  Sistem membandingkan wajah kamu secara aman di server dengan 5 vektor pose yang
                  sudah terdaftar.
                </Typography>

                <div>
                  <div className='flex justify-between text-xs mb-1'>
                    <span>Progres Penguncian Wajah</span>
                    <span className='font-semibold'>{matchStreak}%</span>
                  </div>
                  <LinearProgress
                    variant='determinate'
                    value={matchStreak}
                    color={matchStreak > 60 ? 'success' : 'primary'}
                    className='bs-2 rounded'
                  />
                </div>

                {errorMessage && (
                  <Alert severity='error'>
                    {errorMessage}
                  </Alert>
                )}

                <Divider />

                <div className='flex flex-wrap gap-2'>
                  <Button
                    variant='tonal'
                    color='primary'
                    startIcon={<i className='tabler-refresh' />}
                    onClick={() => void startScanner(biometric.descriptors)}
                  >
                    Scan Ulang
                  </Button>
                  <Button
                    component={Link}
                    href={backHref}
                    variant='outlined'
                    color='secondary'
                  >
                    Pakai Kode Manual Saja
                  </Button>
                </div>
              </CardContent>
            </Card>
          </Grid>
        </>
      )}
    </Grid>
  )
}
