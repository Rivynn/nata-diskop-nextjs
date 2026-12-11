'use client'

// React Imports
import { useEffect, useState } from 'react'

// MUI Imports
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'

import QRCode from 'qrcode'

import { notify } from '@/libs/toast'

type Props = {
  open: boolean
  onClose: () => void
  sessionTitle: string
  sessionNumber: number
  attendanceCode: string
  checkInUrl: string
  openedAtLabel: string
  durationLabel: string
}

const SessionQrModal = ({
                          open,
                          onClose,
                          sessionTitle,
                          sessionNumber,
                          attendanceCode,
                          checkInUrl,
                          openedAtLabel,
                          durationLabel
                        }: Props) => {
  const [copied, setCopied] = useState<'CODE' | 'LINK' | null>(null)
  const [qrDataUrl, setQrDataUrl] = useState<string>('')

  const qrContent = checkInUrl || attendanceCode

  useEffect(() => {
    let active = true
    if (!open || !qrContent) {
      setQrDataUrl('')
      return
    }

    QRCode.toDataURL(qrContent, {
      width: 320,
      margin: 2,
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
  }, [open, qrContent])

  const handleCopy = async (text: string, type: 'CODE' | 'LINK') => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(type)
      notify.success(type === 'CODE' ? 'Kode absensi disalin.' : 'Tautan absensi disalin.')
      setTimeout(() => setCopied(null), 1800)
    } catch {
      notify.error('Gagal menyalin ke clipboard.')
    }
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth='md' fullWidth>
      <DialogTitle sx={{ pb: 1.5, textAlign: 'center' }}>
        <Typography component='div' variant='caption' fontWeight={700} color='primary.main'>
          SESI {sessionNumber} • ABSENSI LANGSUNG
        </Typography>
        <Typography component='div' variant='h6' fontWeight={700}>
          {sessionTitle}
        </Typography>
      </DialogTitle>

      <DialogContent dividers className='py-6'>
        <div className='flex flex-col md:flex-row items-center justify-center gap-8'>
          {/* QR Code Besar */}
          <Box
            sx={{
              p: 3,
              borderRadius: 3,
              bgcolor: '#ffffff',
              border: '2px solid',
              borderColor: 'divider',
              boxShadow: 2,
              flexShrink: 0
            }}
          >
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                width={280}
                height={280}
                alt={`QR Code Absensi ${attendanceCode}`}
                className='block'
              />
            ) : (
              <Skeleton variant='rounded' width={280} height={280} />
            )}
          </Box>

          {/* Kode Absensi & Info Sesi */}
          <div className='flex flex-col items-center md:items-start gap-4 flex-1 max-w-sm w-full'>
            <div className='text-center md:text-left'>
              <Typography component='div' variant='body2' color='text.secondary'>
                Scan QR di samping atau masukkan Kode Absensi:
              </Typography>
              <Chip
                color='primary'
                variant='tonal'
                label={attendanceCode}
                sx={{
                  mt: 1.5,
                  px: 2.5,
                  py: 3,
                  fontWeight: 800,
                  fontSize: '1.65rem',
                  letterSpacing: '0.08em'
                }}
              />
            </div>

            <Box
              className='w-full rounded-lg border p-3.5 text-sm flex flex-col gap-1.5'
              sx={{ borderColor: 'divider', bgcolor: 'action.hover' }}
            >
              <div className='flex justify-between gap-3'>
                <span className='text-textSecondary'>Dibuka pada:</span>
                <strong className='text-textPrimary'>{openedAtLabel}</strong>
              </div>
              <div className='flex justify-between gap-3'>
                <span className='text-textSecondary'>Durasi aktif:</span>
                <strong className='text-textPrimary'>{durationLabel}</strong>
              </div>
            </Box>

            <div className='flex items-center gap-2.5 w-full'>
              <Button
                fullWidth
                variant='tonal'
                color='primary'
                startIcon={<i className='tabler-copy' />}
                onClick={() => handleCopy(attendanceCode, 'CODE')}
              >
                {copied === 'CODE' ? 'Kode Tersalin' : 'Salin Kode'}
              </Button>
              <Button
                fullWidth
                variant='tonal'
                color='secondary'
                startIcon={<i className='tabler-link' />}
                onClick={() => handleCopy(checkInUrl, 'LINK')}
              >
                {copied === 'LINK' ? 'Link Tersalin' : 'Salin Link'}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>

      <DialogActions className='px-6 py-3.5'>
        <Button variant='contained' onClick={onClose}>
          Tutup Tampilan
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default SessionQrModal
