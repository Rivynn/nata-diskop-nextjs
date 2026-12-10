'use client'

import { useEffect, useState } from 'react'

import QRCode from 'qrcode'

export type ReportColumn<TKey extends string = string> = {
  key: TKey
  label: string
  align?: 'left' | 'right' | 'center'
  wrap?: boolean
}

export type ReportFooterCell = {
  colSpan?: number
  value: string | number
  align?: 'left' | 'right' | 'center'
  bold?: boolean
}

export type GenericPrintableReport<TKey extends string = string> = {
  title: string
  subtitle?: string
  filterSummary: string
  columns: ReportColumn<TKey>[]
  rows: Record<TKey, string | number>[]
  footerCells?: ReportFooterCell[]
  emptyMessage?: string
}

export type InstitutionHeaderDTO = {
  applicationName: string
  institutionName: string
  email: string
  phoneNumber: string
  address: string
  logoUrl: string | null
}

export type SignerDTO = {
  id: string
  fullName: string
  nip: string | null
  signaturePublicId: string | null
  signatureImageUrl: string | null
}

type Props<TKey extends string = string> = {
  docNumber: string
  generatedAt: string
  verificationUrl: string
  institution: InstitutionHeaderDTO
  signer: SignerDTO | null
  report: GenericPrintableReport<TKey>
}

const PrintableReportSheet = <TKey extends string = string>({
                                                              docNumber,
                                                              generatedAt,
                                                              verificationUrl,
                                                              institution,
                                                              signer,
                                                              report
                                                            }: Props<TKey>) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('')

  useEffect(() => {
    let active = true

    if (!verificationUrl) {
      setQrDataUrl('')

      return
    }

    void QRCode.toDataURL(verificationUrl, {
      width: 120,
      margin: 1,
      errorCorrectionLevel: 'M'
    })
      .then(url => {
        if (active) setQrDataUrl(url)
      })
      .catch(err => {
        console.error('QR generation failed:', err)
      })

    return () => {
      active = false
    }
  }, [verificationUrl])

  const formattedPrintDate = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(generatedAt))

  return (
    <div className='print-only-sheet'>
      {/* Kop Surat Instansi: Logo Permanen di Kiri, Identitas di Tengah */}
      <div className='flex items-center gap-5 border-b-[3px] border-gray-900 pb-3'>
        <div className='flex h-20 w-16 shrink-0 items-center justify-center'>
          <img
            src='/images/logos/logo-diskop.png'
            alt={institution.institutionName || 'Logo Diskop'}
            className='max-h-20 max-w-16 object-contain'
          />
        </div>

        <div className='flex-1 text-center'>
          <div className='text-xs font-semibold uppercase tracking-wider text-gray-800'>
            {institution.applicationName}
          </div>
          <div className='text-base font-extrabold uppercase tracking-wide text-gray-900'>
            {institution.institutionName}
          </div>
          <div className='mt-0.5 text-[11px] text-gray-700'>
            {institution.address}
          </div>
          <div className='text-[11px] text-gray-700'>
            Telp: {institution.phoneNumber} • Email: {institution.email}
          </div>
        </div>
      </div>

      {/* Judul Laporan & Info Cetak */}
      <div className='my-4 text-center'>
        <div className='text-sm font-bold uppercase underline underline-offset-4 text-gray-900'>
          {report.title}
        </div>
        <div className='mt-1 text-[11px] text-gray-700'>
          Dicetak pada {formattedPrintDate} • No. Dokumen: {docNumber}
        </div>
        <div className='mt-0.5 text-[11px] text-gray-600'>
          Filter: {report.filterSummary}
        </div>
      </div>

      {/* Tabel Polos Tanpa Design */}
      <table className='report-print-table'>
        <thead>
        <tr>
          {report.columns.map(col => (
            <th
              key={col.key}
              style={{
                textAlign: col.align ?? 'left',
                whiteSpace: col.wrap ? 'normal' : 'nowrap'
              }}
            >
              {col.label}
            </th>
          ))}
        </tr>
        </thead>

        <tbody>
        {report.rows.length > 0 ? (
          <>
            {report.rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {report.columns.map(col => (
                  <td
                    key={col.key}
                    style={{
                      textAlign: col.align ?? 'left',
                      whiteSpace: col.wrap ? 'normal' : 'nowrap'
                    }}
                  >
                    {row[col.key]}
                  </td>
                ))}
              </tr>
            ))}

            {report.footerCells && report.footerCells.length > 0 && (
              <tr>
                {report.footerCells.map((cell, idx) => (
                  <td
                    key={idx}
                    colSpan={cell.colSpan ?? 1}
                    className={cell.bold !== false ? 'font-bold' : undefined}
                    style={{
                      textAlign: cell.align ?? 'left',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {cell.value}
                  </td>
                ))}
              </tr>
            )}
          </>
        ) : (
          <tr>
            <td
              colSpan={report.columns.length}
              className='py-6 text-center text-gray-700'
            >
              {report.emptyMessage || 'Tidak ada data sesuai filter yang dipilih.'}
            </td>
          </tr>
        )}
        </tbody>
      </table>

      {/* Pengesahan & QR Code Tanda Tangan */}
      <div className='mt-7 flex items-end justify-between gap-6'>
        <div className='flex items-start gap-3'>
          {qrDataUrl && (
            <img
              src={qrDataUrl}
              alt='QR Tanda Tangan Digital'
              className='h-24 w-24 border border-gray-800 p-1'
            />
          )}

          <div className='max-w-xs text-[11px] text-gray-800'>
            <div className='font-bold text-gray-900'>
              Verifikasi Tanda Tangan Digital
            </div>
            <p className='mt-0.5 text-gray-600'>
              Scan QR Code untuk memvalidasi keaslian dokumen dan penandatangan.
            </p>
            {signer?.signaturePublicId && (
              <p className='mt-1 font-mono text-[10px] text-gray-700'>
                Ref: {signer.signaturePublicId}
              </p>
            )}
          </div>
        </div>

        <div className='min-w-[210px] text-center text-xs text-gray-900'>
          <p className='text-gray-700'>Mengesahkan,</p>

          <div className='my-1.5 flex h-14 items-center justify-center'>
            {signer?.signatureImageUrl ? (
              <img
                src={signer.signatureImageUrl}
                alt={`Tanda tangan ${signer.fullName}`}
                className='max-h-14 object-contain'
              />
            ) : (
              <span className='text-[10px] italic text-gray-500'>
                (Sah secara elektronik via QR)
              </span>
            )}
          </div>

          <p className='font-bold underline'>
            {signer?.fullName ?? 'Pejabat Penandatangan'}
          </p>
          {signer?.nip && <p className='text-[11px] text-gray-700'>NIP. {signer.nip}</p>}
        </div>
      </div>
    </div>
  )
}

export default PrintableReportSheet
