import { NextRequest, NextResponse } from 'next/server'
import QRCode from 'qrcode'

import { prisma } from '@/libs/prisma'
import { mapCertificateRecord } from '@/libs/certificate-mapper'

type RouteContext = {
  params: Promise<{ id: string }>
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatTanggalIndo(value?: string | Date | null): string {
  if (!value) return '-'
  const d = value instanceof Date ? value : new Date(value)

  if (Number.isNaN(d.getTime())) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(d)
}

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params

    const [record, generalSetting] = await Promise.all([
      prisma.trainingCertificate.findUnique({
        where: { id },
        include: {
          participant: {
            include: {
              user: {
                include: {
                  participantProfile: true
                }
              }
            }
          },
          training: {
            include: {
              category: {
                select: { name: true }
              }
            }
          },
          assessment: {
            select: {
              finalScore: true,
              gradeLabel: true
            }
          },
          issuedBy: {
            select: {
              id: true,
              fullName: true,
              email: true,
              nip: true,
              signatures: {
                where: { isActive: true, revokedAt: null },
                orderBy: { version: 'desc' },
                take: 1,
                select: {
                  publicId: true,
                  imageUrl: true
                }
              }
            }
          }
        }
      }),
      prisma.systemGeneralSetting.findUnique({
        where: { key: 'DEFAULT' }
      })
    ])

    if (!record) {
      return NextResponse.json(
        { message: 'Data sertifikat tidak ditemukan.' },
        { status: 404 }
      )
    }

    const mapped = mapCertificateRecord(record)

    if (mapped.status !== 'issued') {
      return new NextResponse(
        `<!doctype html>
        <html lang="id">
          <head><meta charset="utf-8" /><title>Sertifikat Belum Terbit</title></head>
          <body style="font-family: 'Segoe UI', sans-serif; padding: 48px; text-align: center; color: #1e293b;">
            <h2 style="margin-bottom: 8px;">Sertifikat Belum Berstatus Terbit</h2>
            <p style="color: #64748b;">Terbitkan sertifikat terlebih dahulu sebelum mencetak.</p>
          </body>
        </html>`,
        {
          status: 400,
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        }
      )
    }

    const origin = new URL(req.url).origin
    const fallbackVerifyUrl = `${origin}/verify/certificate/${encodeURIComponent(
      record.publicId || mapped.certificateNumber
    )}`

    const verificationUrl =
      mapped.verificationUrl && /^https?:\/\//i.test(mapped.verificationUrl)
        ? mapped.verificationUrl
        : mapped.verificationUrl
          ? `${origin}${mapped.verificationUrl.startsWith('/') ? '' : '/'}${mapped.verificationUrl}`
          : fallbackVerifyUrl

    const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
      width: 180,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff'
      }
    })

    const institutionName =
      generalSetting?.institutionName || 'DINAS KOPERASI DAN UMKM'
    const applicationName =
      generalSetting?.applicationName || 'PEMERINTAH KOTA BANJARBARU'

    const activeSignature = record.issuedBy?.signatures?.[0] ?? null
    const signerName =
      record.issuedBy?.fullName || mapped.issuedBy || 'Kepala Dinas / Pejabat Berwenang'
    const signerNip = record.issuedBy?.nip || null

    const startDateText = formatTanggalIndo(record.training.startDate)
    const endDateText = formatTanggalIndo(record.training.endDate)
    const periodText =
      record.training.startDate && record.training.endDate
        ? `${startDateText} s.d. ${endDateText}`
        : startDateText !== '-'
          ? startDateText
          : null

    const scoreText =
      record.assessment?.finalScore != null
        ? `${Number(record.assessment.finalScore).toFixed(1)}${
          record.assessment.gradeLabel ? ` (${record.assessment.gradeLabel})` : ''
        }`
        : null

    const html = `<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8" />
    <title>Sertifikat - ${escapeHtml(mapped.certificateNumber)}</title>
    <style>
      @page {
        size: A4 landscape;
        margin: 0;
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        padding: 24px;
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        background: #eef2f6;
        color: #0f172a;
        display: flex;
        flex-direction: column;
        align-items: center;
      }

      .toolbar {
        margin-bottom: 18px;
        display: flex;
        gap: 10px;
      }

      .btn {
        background: #0f5132;
        color: #ffffff;
        border: none;
        padding: 10px 20px;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(15, 81, 50, 0.22);
      }

      .btn:hover {
        background: #0b3d26;
      }

      .btn-secondary {
        background: #475569;
        box-shadow: none;
      }

      /* Kanvas A4 Landscape proporsional */
      .certificate-canvas {
        position: relative;
        width: 297mm;
        height: 210mm;
        background: #ffffff;
        overflow: hidden;
        box-shadow: 0 20px 45px rgba(15, 23, 42, 0.14);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 10mm;
      }

      /* Pola watermark halus di tengah */
      .watermark {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        pointer-events: none;
        opacity: 0.045;
        z-index: 0;
      }

      .watermark img {
        width: 260px;
        height: 260px;
        object-fit: contain;
        filter: grayscale(100%);
      }

      /* Bingkai Luar & Dalam (Emerald + Gold) */
      .outer-frame {
        position: relative;
        z-index: 1;
        width: 100%;
        height: 100%;
        border: 4px solid #0f5132;
        padding: 4px;
        display: flex;
      }

      .inner-frame {
        position: relative;
        width: 100%;
        height: 100%;
        border: 1.5px solid #c59b27;
        padding: 12mm 16mm 11mm;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        background: linear-gradient(
          180deg,
          rgba(248, 250, 252, 0.75) 0%,
          rgba(255, 255, 255, 0.96) 28%,
          rgba(255, 255, 255, 0.96) 75%,
          rgba(240, 253, 244, 0.45) 100%
        );
      }

      /* Ornamen Sudut */
      .corner {
        position: absolute;
        width: 34px;
        height: 34px;
        border-color: #c59b27;
        border-style: solid;
        pointer-events: none;
      }

      .corner-tl {
        top: 6px;
        left: 6px;
        border-width: 3px 0 0 3px;
      }

      .corner-tr {
        top: 6px;
        right: 6px;
        border-width: 3px 3px 0 0;
      }

      .corner-bl {
        bottom: 6px;
        left: 6px;
        border-width: 0 0 3px 3px;
      }

      .corner-br {
        bottom: 6px;
        right: 6px;
        border-width: 0 3px 3px 0;
      }

      /* Header Instansi & Judul */
      .header {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
      }

      .inst-banner {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 8px;
      }

      .inst-logo {
        width: 48px;
        height: 48px;
        object-fit: contain;
      }

      .inst-text {
        text-align: left;
      }

      .inst-parent {
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 1.5px;
        color: #475569;
        text-transform: uppercase;
      }

      .inst-name {
        font-size: 13px;
        font-weight: 800;
        letter-spacing: 0.6px;
        color: #0f5132;
        text-transform: uppercase;
      }

      .title-divider {
        width: 120px;
        height: 2px;
        background: linear-gradient(90deg, transparent, #c59b27, transparent);
        margin: 4px 0 6px;
      }

      .cert-title {
        margin: 0;
        font-family: Georgia, 'Times New Roman', serif;
        font-size: 38px;
        font-weight: 700;
        letter-spacing: 6px;
        color: #0f172a;
        line-height: 1.05;
      }

      .cert-subtitle {
        margin-top: 3px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 3px;
        text-transform: uppercase;
        color: #b48618;
      }

      .cert-number {
        margin-top: 6px;
        display: inline-block;
        padding: 3px 14px;
        border-radius: 999px;
        background: #f1f5f9;
        border: 1px solid #cbd5e1;
        font-family: 'Consolas', 'Courier New', monospace;
        font-size: 12px;
        font-weight: 600;
        color: #334155;
      }

      /* Konten Utama Penerima */
      .content {
        text-align: center;
        margin: 6px 0;
      }

      .given-label {
        font-size: 13px;
        color: #475569;
        margin-bottom: 4px;
      }

      .recipient-name {
        font-family: Georgia, 'Times New Roman', serif;
        font-size: 32px;
        font-weight: 700;
        color: #0f5132;
        display: inline-block;
        padding: 2px 34px 6px;
        border-bottom: 2px solid #c59b27;
        line-height: 1.2;
      }

      .recipient-meta {
        margin-top: 6px;
        font-size: 12.5px;
        color: #475569;
      }

      .completion-text {
        margin-top: 12px;
        font-size: 13px;
        color: #334155;
      }

      .training-name {
        margin: 5px auto 6px;
        max-width: 82%;
        font-size: 21px;
        font-weight: 800;
        color: #0f172a;
        line-height: 1.25;
      }

      .training-details {
        display: flex;
        justify-content: center;
        flex-wrap: wrap;
        gap: 8px 18px;
        font-size: 12px;
        color: #475569;
      }

      .detail-pill {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        padding: 3px 10px;
        border-radius: 4px;
      }

      /* Footer: QR Verifikasi + Cap/Seal + Tanda Tangan */
      .footer {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 20px;
        margin-top: 8px;
      }

      .qr-section {
        display: flex;
        align-items: center;
        gap: 10px;
        max-width: 340px;
        text-align: left;
      }

      .qr-box {
        width: 78px;
        height: 78px;
        padding: 4px;
        background: #ffffff;
        border: 1.5px solid #0f5132;
        border-radius: 6px;
        flex-shrink: 0;
      }

      .qr-box img {
        width: 100%;
        height: 100%;
        display: block;
      }

      .qr-info {
        font-size: 10px;
        line-height: 1.4;
        color: #475569;
      }

      .qr-title {
        font-weight: 700;
        color: #0f5132;
        font-size: 10.5px;
        margin-bottom: 2px;
      }

      .qr-code-id {
        font-family: monospace;
        font-size: 9.5px;
        color: #0f172a;
        margin-top: 2px;
      }

      /* Lencana Emas Tengah */
      .seal-badge {
        width: 74px;
        height: 74px;
        border-radius: 50%;
        border: 2px dashed #c59b27;
        background: radial-gradient(circle, #fef9c3 0%, #fde68a 100%);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        color: #78350f;
        flex-shrink: 0;
        box-shadow: inset 0 0 0 3px #ffffff;
      }

      .seal-top {
        font-size: 8px;
        font-weight: 800;
        letter-spacing: 1px;
        text-transform: uppercase;
      }

      .seal-main {
        font-size: 11px;
        font-weight: 900;
        letter-spacing: 0.5px;
        margin: 1px 0;
      }

      .seal-sub {
        font-size: 7.5px;
        font-weight: 700;
      }

      /* Blok Tanda Tangan */
      .signature-section {
        min-width: 245px;
        text-align: center;
        font-size: 12px;
      }

      .sign-date {
        color: #475569;
        margin-bottom: 2px;
      }

      .sign-role {
        font-weight: 600;
        color: #1e293b;
      }

      .sign-image-wrap {
        height: 54px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 3px 0;
      }

      .sign-image-wrap img {
        max-height: 52px;
        max-width: 170px;
        object-fit: contain;
      }

      .sign-placeholder {
        font-size: 10px;
        font-style: italic;
        color: #94a3b8;
      }

      .sign-name {
        font-weight: 700;
        color: #0f172a;
        border-top: 1.5px solid #0f172a;
        padding-top: 4px;
        display: inline-block;
        min-width: 200px;
      }

      .sign-nip {
        font-size: 11px;
        color: #475569;
        margin-top: 2px;
      }

      @media print {
        body {
          background: #ffffff;
          padding: 0;
          margin: 0;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }

        .toolbar {
          display: none !important;
        }

        .certificate-canvas {
          box-shadow: none;
          margin: 0;
          width: 297mm;
          height: 210mm;
          page-break-after: avoid;
        }
      }
    </style>
  </head>
  <body>
    <div class="toolbar">
      <button class="btn" onclick="window.print()">Cetak / Simpan PDF</button>
      <button class="btn btn-secondary" onclick="window.close()">Tutup</button>
    </div>

    <div class="certificate-canvas">
      <div class="watermark">
        <img src="/images/logos/logo-diskop.png" alt="" />
      </div>

      <div class="outer-frame">
        <div class="inner-frame">
          <div class="corner corner-tl"></div>
          <div class="corner corner-tr"></div>
          <div class="corner corner-bl"></div>
          <div class="corner corner-br"></div>

          <!-- Header -->
          <div class="header">
            <div class="inst-banner">
              <img
                src="/images/logos/logo-diskop.png"
                alt="${escapeHtml(institutionName)}"
                class="inst-logo"
              />
              <div class="inst-text">
                <div class="inst-parent">${escapeHtml(applicationName)}</div>
                <div class="inst-name">${escapeHtml(institutionName)}</div>
              </div>
            </div>

            <div class="title-divider"></div>
            <h1 class="cert-title">SERTIFIKAT</h1>
            <div class="cert-subtitle">Penghargaan &amp; Penyelesaian Pelatihan</div>
            <div class="cert-number">Nomor: ${escapeHtml(mapped.certificateNumber)}</div>
          </div>

          <!-- Body -->
          <div class="content">
            <div class="given-label">Diberikan dengan bangga kepada:</div>
            <div class="recipient-name">${escapeHtml(mapped.participant.fullName)}</div>
            <div class="recipient-meta">
              ${escapeHtml(mapped.participant.institution || 'Peserta Umum')} • ID Peserta: <strong>${escapeHtml(mapped.participant.participantCode)}</strong>
            </div>

            <div class="completion-text">
              Telah mengikuti dan dinyatakan <strong>LULUS</strong> dalam program pelatihan:
            </div>
            <div class="training-name">${escapeHtml(mapped.training.trainingName)}</div>

            <div class="training-details">
              ${
      mapped.training.trainingBatch && mapped.training.trainingBatch !== '-'
        ? `<span class="detail-pill">Batch: <strong>${escapeHtml(mapped.training.trainingBatch)}</strong></span>`
        : ''
    }
              ${
      record.training.category?.name
        ? `<span class="detail-pill">Bidang: <strong>${escapeHtml(record.training.category.name)}</strong></span>`
        : ''
    }
              ${
      periodText
        ? `<span class="detail-pill">Pelaksanaan: <strong>${escapeHtml(periodText)}</strong></span>`
        : ''
    }
              ${
      scoreText
        ? `<span class="detail-pill">Nilai Akhir: <strong>${escapeHtml(scoreText)}</strong></span>`
        : ''
    }
            </div>
          </div>

          <!-- Footer -->
          <div class="footer">
            <div class="qr-section">
              <div class="qr-box">
                <img src="${qrDataUrl}" alt="QR Verifikasi Sertifikat" />
              </div>
              <div class="qr-info">
                <div class="qr-title">Verifikasi Keaslian Digital</div>
                <div>Pindai QR Code di samping untuk memvalidasi keabsahan sertifikat secara daring.</div>
                <div class="qr-code-id">ID: ${escapeHtml(record.publicId)}</div>
              </div>
            </div>

            <div class="seal-badge">
              <span class="seal-top">Terverifikasi</span>
              <span class="seal-main">RESMI</span>
              <span class="seal-sub">DISKOP</span>
            </div>

            <div class="signature-section">
              <div class="sign-date">Banjarbaru, ${escapeHtml(formatTanggalIndo(mapped.issuedAt))}</div>
              <div class="sign-role">Penyelenggara Pelatihan,</div>

              <div class="sign-image-wrap">
                ${
      activeSignature?.imageUrl
        ? `<img src="${escapeHtml(activeSignature.imageUrl)}" alt="Tanda tangan ${escapeHtml(signerName)}" />`
        : `<span class="sign-placeholder">(Ditandatangani secara elektronik)</span>`
    }
              </div>

              <div class="sign-name">${escapeHtml(signerName)}</div>
              ${signerNip ? `<div class="sign-nip">NIP. ${escapeHtml(signerNip)}</div>` : ''}
            </div>
          </div>
        </div>
      </div>
    </div>

    <script>
      window.addEventListener('load', () => {
        setTimeout(() => window.print(), 300)
      })
    </script>
  </body>
</html>`

    return new NextResponse(html, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' }
    })
  } catch (error) {
    console.error('[GET /api/certificates/[id]/print]', error)

    return NextResponse.json(
      { message: 'Gagal membuat halaman cetak sertifikat.' },
      { status: 500 }
    )
  }
}
