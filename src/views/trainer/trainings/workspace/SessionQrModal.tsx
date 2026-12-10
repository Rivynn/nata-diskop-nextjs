'use client'

// React Imports
import { useMemo, useState } from 'react'

// MUI Imports
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Typography from '@mui/material/Typography'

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

const buildQrMatrix = (seedText: string, size = 25): boolean[][] => {
  const matrix: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  )

  const drawFinder = (rowStart: number, colStart: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = rowStart + r
        const cc = colStart + c
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue

        const isBorder = r === 0 || r === 6 || c === 0 || c === 6
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4
        const isInsideBox = r >= 0 && r <= 6 && c >= 0 && c <= 6

        matrix[rr][cc] = isInsideBox ? isBorder || isCenter : false
      }
    }
  }

  drawFinder(0, 0)
  drawFinder(0, size - 7)
  drawFinder(size - 7, 0)

  let hash = 2166136261
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 8 && c < 8
      const inTopRight = r < 8 && c >= size - 8
      const inBottomLeft = r >= size - 8 && c < 8
      if (inTopLeft || inTopRight || inBottomLeft) continue

      hash = Math.imul(hash ^ (r * 31 + c * 17 + iSafe(r, c)), 16777619)
      matrix[r][c] = ((hash >>> 0) % 100) < 46
    }
  }

  return matrix
}

const iSafe = (r: number, c: number) => ((r + 3) * (c + 7)) % 97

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

  const qrMatrix = useMemo(
    () => buildQrMatrix(`${attendanceCode}|${checkInUrl}`),
    [attendanceCode, checkInUrl]
  )

  const handleCopy = async (text: string, type: 'CODE' | 'LINK') => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(type)
      setTimeout(() => setCopied(null), 1800)
    } catch {
      // Abaikan jika clipboard diblokir browser
    }
  }

  const gridSize = qrMatrix.length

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
            <svg
              width={280}
              height={280}
              viewBox={`0 0 ${gridSize} ${gridSize}`}
              shapeRendering='crispEdges'
              aria-label={`QR Code Absensi ${attendanceCode}`}
            >
              <rect width={gridSize} height={gridSize} fill='#ffffff' />
              {qrMatrix.map((row, rIdx) =>
                row.map((cell, cIdx) =>
                  cell ? (
                    <rect
                      key={`${rIdx}-${cIdx}`}
                      x={cIdx}
                      y={rIdx}
                      width={1}
                      height={1}
                      fill='#111827'
                    />
                  ) : null
                )
              )}
            </svg>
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
