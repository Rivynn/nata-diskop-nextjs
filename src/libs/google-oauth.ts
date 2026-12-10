import crypto from 'node:crypto'

export interface GoogleProfile {
  sub: string
  email: string
  email_verified?: boolean
  name?: string
  picture?: string
}

function getGoogleEnv() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim()
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim()
  const redirectUri = process.env.GOOGLE_REDIRECT_URI?.trim()

  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error(
      'GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, atau GOOGLE_REDIRECT_URI belum diatur di .env'
    )
  }

  return { clientId, clientSecret, redirectUri }
}

function getStateSecret(): string {
  const { clientSecret } = getGoogleEnv()

  return (
    process.env.OAUTH_STATE_SECRET?.trim() ||
    process.env.JWT_SECRET?.trim() ||
    process.env.NEXTAUTH_SECRET?.trim() ||
    clientSecret
  )
}

export function createSignedOAuthState(): string {
  const secret = getStateSecret()
  const nonce = crypto.randomBytes(16).toString('hex')
  const exp = Math.floor(Date.now() / 1000) + 60 * 10
  const payload = `${nonce}.${exp}`
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex')

  return `${payload}.${sig}`
}

export function verifySignedOAuthState(state?: string | null): boolean {
  if (!state) return false

  const parts = state.split('.')
  if (parts.length !== 3) return false

  const [nonce, expStr, sig] = parts
  const exp = Number(expStr)

  if (!nonce || !/^\d+$/.test(expStr) || !Number.isFinite(exp) || exp <= Math.floor(Date.now() / 1000)) {
    return false
  }

  const secret = getStateSecret()
  const expectedSig = crypto.createHmac('sha256', secret).update(`${nonce}.${expStr}`).digest('hex')

  const sigBuf = Buffer.from(sig, 'hex')
  const expectedBuf = Buffer.from(expectedSig, 'hex')

  if (sigBuf.length === 0 || sigBuf.length !== expectedBuf.length) return false

  return crypto.timingSafeEqual(sigBuf, expectedBuf)
}

export function getGoogleLoginUrl(state: string): string {
  const { clientId, redirectUri } = getGoogleEnv()

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account'
  })

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
}

export async function fetchGoogleUserFromCode(code: string): Promise<GoogleProfile> {
  const cleanCode = code?.trim()
  if (!cleanCode) {
    throw new Error('Kode otorisasi Google tidak ditemukan.')
  }

  const { clientId, clientSecret, redirectUri } = getGoogleEnv()

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code: cleanCode,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code'
    }),
    cache: 'no-store'
  })

  const tokenBody = (await tokenRes.json().catch(() => null)) as {
    access_token?: string
    error?: string
    error_description?: string
  } | null

  if (!tokenRes.ok) {
    const detail = tokenBody?.error_description || tokenBody?.error || 'Gagal menukar kode otorisasi Google.'
    throw new Error(`Google token exchange gagal: ${detail}`)
  }

  const accessToken = tokenBody?.access_token?.trim()
  if (!accessToken) {
    throw new Error('Access token Google tidak valid.')
  }

  const userRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: 'no-store'
  })

  const userBody = (await userRes.json().catch(() => null)) as
    | (GoogleProfile & { error?: string; error_description?: string })
    | null

  if (!userRes.ok) {
    const detail =
      userBody?.error_description || userBody?.error || 'Gagal mengambil data profil dari Google.'
    throw new Error(`Google userinfo gagal: ${detail}`)
  }

  if (!userBody?.sub || !userBody?.email) {
    throw new Error('Informasi akun Google tidak lengkap.')
  }

  if (userBody.email_verified === false) {
    throw new Error('Email akun Google belum terverifikasi.')
  }

  return {
    sub: userBody.sub,
    email: userBody.email.trim().toLowerCase(),
    email_verified: userBody.email_verified,
    name: userBody.name?.trim(),
    picture: userBody.picture?.trim()
  }
}
