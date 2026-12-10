import crypto from 'crypto'

import { prisma } from '@/libs/prisma'

const TOKEN_TTL_MS = 30 * 60 * 1000 // 30 menit

function getSigningSecret(): string {
  return (
    process.env.PASSWORD_RESET_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    'dev-fallback-secret-change-in-production'
  )
}

function getAppBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.APP_URL ||
    process.env.NEXTAUTH_URL ||
    'http://localhost:3000'

  return raw.replace(/\/+$/, '')
}

function createResetToken(payload: { userId: string; email: string; exp: number }): string {
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')

  const signature = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encodedPayload)
    .digest('base64url')

  return `${encodedPayload}.${signature}`
}

async function sendResetEmail(params: {
  to: string
  fullName: string
  resetUrl: string
}): Promise<void> {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env

  if (!SMTP_HOST) {
    if (process.env.NODE_ENV !== 'production') {
      console.info(`[ForgotPassword] Reset link untuk ${params.to}: ${params.resetUrl}`)
    }

    return
  }

  const nodemailer = await import('nodemailer')
  const port = Number(SMTP_PORT || 587)

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth:
      SMTP_USER && SMTP_PASS
        ? {
          user: SMTP_USER,
          pass: SMTP_PASS
        }
        : undefined
  })

  await transporter.sendMail({
    from: SMTP_FROM || SMTP_USER || 'no-reply@banjarbarukota.go.id',
    to: params.to,
    subject: 'Reset Password Akun — DISKOP Kota Banjarbaru',
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222;">
        <h2>Permintaan Reset Password</h2>
        <p>Halo ${params.fullName},</p>
        <p>Kami menerima permintaan untuk mengatur ulang password akun Anda. Klik tautan di bawah ini (berlaku selama 30 menit):</p>
        <p>
          <a href="${params.resetUrl}" style="display:inline-block;padding:10px 18px;background:#7367F0;color:#fff;text-decoration:none;border-radius:6px;">
            Atur Ulang Password
          </a>
        </p>
        <p>Jika Anda tidak merasa meminta reset password, abaikan email ini.</p>
      </div>
    `
  })
}

export class ForgotPasswordService {
  static async requestReset(rawEmail: string): Promise<{ message: string }> {
    const email = rawEmail.trim().toLowerCase()

    // Cari user aktif di database berdasarkan email
    const user = await prisma.user.findFirst({
      where: {
        email,
        deletedAt: null,
        isActive: true,
        status: 'ACTIVE'
      },
      select: {
        id: true,
        email: true,
        fullName: true
      }
    })

    if (user?.email) {
      const token = createResetToken({
        userId: user.id,
        email: user.email,
        exp: Date.now() + TOKEN_TTL_MS
      })

      const resetUrl = `${getAppBaseUrl()}/auth/reset-password?token=${encodeURIComponent(token)}`

      await sendResetEmail({
        to: user.email,
        fullName: user.fullName,
        resetUrl
      })

      await prisma.activityLog.create({
        data: {
          userId: user.id,
          actorName: user.fullName,
          activity: 'Request forgot password',
          action: 'FORGOT_PASSWORD_REQUESTED',
          module: 'AUTH',
          description: `Permintaan link reset password dikirim ke ${user.email}`,
          targetType: 'User',
          targetId: user.id,
          targetName: user.email
        }
      })
    }

    // Pesan generik agar aman dari enumerasi email
    return {
      message:
        'Jika email terdaftar dan aktif, instruksi reset password telah dikirimkan ke alamat email tersebut.'
    }
  }
}
