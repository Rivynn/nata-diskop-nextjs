'use client'

import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Typography from '@mui/material/Typography'

import type { TrainerTrainingSessionItem } from '@/services/trainer/training-sessions.service'

type Props = {
  open: boolean
  onClose: () => void
  training: {
    code: string
    title: string
    batchLabel: string | null
  }
  session: TrainerTrainingSessionItem
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function formatSessionDateIndo(iso?: string | null): string {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  }).format(d)
}

export default function BlankAttendancePrintDialog({
  open,
  onClose,
  training,
  session
}: Props) {
  const rows = session.attendances
  const extraBlankRows = 2
  const dateLabel = formatSessionDateIndo(session.sessionDate)

  const handlePrint = () => {
    const win = window.open('', '_blank', 'width=900,height=700')
    if (!win) {
      window.print()
      return
    }

    const rowHtml = rows
      .map((r, idx) => {
        const num = idx + 1
        const isOdd = num % 2 === 1
        const inst = [r.institution].filter(Boolean).join(', ') || '-'
        return `
          <tr>
            <td style="text-align:center;font-weight:600;">${num}</td>
            <td>${escapeHtml(r.participantCode || '-')}</td>
            <td style="font-weight:600;">${escapeHtml(r.fullName)}</td>
            <td>${escapeHtml(inst)}</td>
            <td style="padding:10px 12px;vertical-align:middle;">
              <div style="display:flex;justify-content:${isOdd ? 'flex-start' : 'flex-end'};font-size:11px;color:#475569;">
                <span>${num}. ..............................</span>
              </div>
            </td>
          </tr>
        `
      })
      .join('')

    const spareHtml = Array.from({ length: extraBlankRows })
      .map((_, i) => {
        const num = rows.length + i + 1
        const isOdd = num % 2 === 1
        return `
          <tr>
            <td style="text-align:center;color:#64748b;">${num}</td>
            <td></td>
            <td></td>
            <td></td>
            <td style="padding:10px 12px;vertical-align:middle;">
              <div style="display:flex;justify-content:${isOdd ? 'flex-start' : 'flex-end'};font-size:11px;color:#64748b;">
                <span>${num}. ..............................</span>
              </div>
            </td>
          </tr>
        `
      })
      .join('')

    const html = `
      <!doctype html>
      <html lang="id">
      <head>
        <meta charset="utf-8" />
        <title>Daftar Hadir Peserta - ${escapeHtml(training.code)} Sesi ${session.sessionNumber}</title>
        <style>
          @page { size: A4 portrait; margin: 14mm 16mm; }
          * { box-sizing: border-box; }
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; font-size: 12px; }
          .header { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 14px; }
          .header h4 { margin: 0; font-size: 13px; letter-spacing: 0.4px; text-transform: uppercase; }
          .header h2 { margin: 4px 0 2px; font-size: 16px; text-transform: uppercase; }
          .header p { margin: 0; font-size: 11px; color: #475569; }
          .meta { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 12px; }
          .meta td { padding: 3px 4px; vertical-align: top; }
          .meta td.label { width: 140px; font-weight: 600; color: #334155; }
          table.sheet { width: 100%; border-collapse: collapse; font-size: 11.5px; }
          table.sheet th, table.sheet td { border: 1px solid #334155; padding: 8px 8px; }
          table.sheet th { background: #f1f5f9; text-align: left; font-weight: 700; }
          table.sheet tr { page-break-inside: avoid; height: 38px; }
          .sign-wrap { margin-top: 28px; display: flex; justify-content: flex-end; }
          .sign-box { width: 240px; text-align: center; font-size: 12px; }
          .sign-space { height: 64px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h4>Pemerintah Kota Banjarbaru • Dinas Koperasi dan Usaha Mikro</h4>
          <h2>Daftar Hadir Peserta Pelatihan</h2>
          <p>Lembar Presensi Tanda Tangan Fisik</p>
        </div>

        <table class="meta">
          <tr>
            <td class="label">Program Pelatihan</td>
            <td>: <strong>${escapeHtml(training.title)}</strong> (${escapeHtml(training.code)}${training.batchLabel ? ` • ${escapeHtml(training.batchLabel)}` : ''})</td>
          </tr>
          <tr>
            <td class="label">Sesi / Pertemuan</td>
            <td>: Sesi ke-${session.sessionNumber} — ${escapeHtml(session.title)}</td>
          </tr>
          <tr>
            <td class="label">Hari / Tanggal</td>
            <td>: ${escapeHtml(dateLabel)}</td>
          </tr>
          <tr>
            <td class="label">Lokasi</td>
            <td>: ${escapeHtml(session.location || '-')}</td>
          </tr>
        </table>

        <table class="sheet">
          <thead>
            <tr>
              <th style="width:40px;text-align:center;">No</th>
              <th style="width:120px;">Kode Peserta</th>
              <th>Nama Lengkap Peserta</th>
              <th style="width:190px;">Instansi / Usaha</th>
              <th style="width:190px;text-align:center;">Tanda Tangan</th>
            </tr>
          </thead>
          <tbody>
            ${rowHtml}
            ${spareHtml}
          </tbody>
        </table>

        <div class="sign-wrap">
          <div class="sign-box">
            <div>Banjarbaru, ${escapeHtml(dateLabel)}</div>
            <div style="font-weight:600;margin-top:4px;">Pelatih / Instruktur Sesi</div>
            <div class="sign-space"></div>
            <div style="border-top:1px solid #334155;padding-top:4px;">(........................................)</div>
          </div>
        </div>
      </body>
      </html>
    `

    win.document.open()
    win.document.write(html)
    win.document.close()
    win.focus()
    setTimeout(() => {
      win.print()
    }, 250)
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth='md' fullWidth>
      <DialogTitle className='flex items-center justify-between gap-2'>
        <div>
          <Typography variant='h6' fontWeight={700}>
            Cetak Format Daftar Hadir Kosong (Tanda Tangan)
          </Typography>
          <Typography variant='caption' color='text.secondary'>
            Sesi {session.sessionNumber}: {session.title} • {dateLabel}
          </Typography>
        </div>
      </DialogTitle>

      <DialogContent dividers>
        <div className='rounded-lg border p-4 bg-white text-slate-900'>
          <div className='text-center border-b-2 border-slate-800 pb-3 mb-4'>
            <div className='text-xs font-bold uppercase tracking-wide'>
              Pemerintah Kota Banjarbaru • Dinas Koperasi dan Usaha Mikro
            </div>
            <div className='text-base font-bold uppercase mt-1'>
              Daftar Hadir Peserta Pelatihan
            </div>
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs mb-4'>
            <div>
              <strong>Pelatihan:</strong> {training.title} ({training.code})
            </div>
            <div>
              <strong>Sesi:</strong> #{session.sessionNumber} — {session.title}
            </div>
            <div>
              <strong>Tanggal:</strong> {dateLabel}
            </div>
            <div>
              <strong>Lokasi:</strong> {session.location || '-'}
            </div>
          </div>

          <div className='overflow-x-auto'>
            <table className='w-full border-collapse text-xs'>
              <thead>
                <tr className='bg-slate-100'>
                  <th className='border border-slate-400 px-2 py-2 text-center w-10'>No</th>
                  <th className='border border-slate-400 px-2 py-2 text-left w-28'>Kode</th>
                  <th className='border border-slate-400 px-2 py-2 text-left'>Nama Peserta</th>
                  <th className='border border-slate-400 px-2 py-2 text-left w-40'>Instansi</th>
                  <th className='border border-slate-400 px-2 py-2 text-center w-44'>
                    Tanda Tangan
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, idx) => {
                  const num = idx + 1
                  return (
                    <tr key={r.participantId} className='h-10'>
                      <td className='border border-slate-400 px-2 py-2 text-center font-semibold'>
                        {num}
                      </td>
                      <td className='border border-slate-400 px-2 py-2'>
                        {r.participantCode || '-'}
                      </td>
                      <td className='border border-slate-400 px-2 py-2 font-medium'>
                        {r.fullName}
                      </td>
                      <td className='border border-slate-400 px-2 py-2'>
                        {r.institution || '-'}
                      </td>
                      <td className='border border-slate-400 px-3 py-2 text-slate-500'>
                        <div
                          className={`flex ${num % 2 === 1 ? 'justify-start' : 'justify-end'}`}
                        >
                          <span>{num}. .................</span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {Array.from({ length: extraBlankRows }).map((_, i) => {
                  const num = rows.length + i + 1
                  return (
                    <tr key={`spare-${i}`} className='h-10 text-slate-400'>
                      <td className='border border-slate-400 px-2 py-2 text-center'>{num}</td>
                      <td className='border border-slate-400 px-2 py-2' />
                      <td className='border border-slate-400 px-2 py-2' />
                      <td className='border border-slate-400 px-2 py-2' />
                      <td className='border border-slate-400 px-3 py-2'>
                        <div
                          className={`flex ${num % 2 === 1 ? 'justify-start' : 'justify-end'}`}
                        >
                          <span>{num}. .................</span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </DialogContent>

      <DialogActions>
        <Button variant='tonal' color='secondary' onClick={onClose}>
          Tutup
        </Button>
        <Button
          variant='contained'
          color='primary'
          startIcon={<i className='tabler-printer' />}
          onClick={handlePrint}
        >
          Cetak Kertas (A4)
        </Button>
      </DialogActions>
    </Dialog>
  )
}
