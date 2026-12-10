import { REGION_API } from '@/types/profile'
import type { ProfileData, ProfileErrors, Region, RegionResponse } from '@/types/profile'

export const formatPhoneNumber = (value: string) => {
  const digits = value.replace(/\D/g, '')
  let normalized = digits

  if (normalized.startsWith('62')) {
    normalized = normalized.slice(2)
  } else if (normalized.startsWith('0')) {
    normalized = normalized.slice(1)
  }

  normalized = normalized.replace(/\D/g, '').slice(0, 12)

  if (normalized && normalized[0] !== '8') {
    return ''
  }

  const groups = normalized.match(/.{1,4}/g) ?? []

  return groups.join(' ')
}

export const normalizePhoneNumber = (value: string) => {
  const digits = value.replace(/\D/g, '')
  let normalized = digits

  if (normalized.startsWith('62')) {
    normalized = normalized.slice(2)
  } else if (normalized.startsWith('0')) {
    normalized = normalized.slice(1)
  }

  return normalized.slice(0, 12)
}

export const maskNik = (nik: string) => {
  if (!nik) return ''
  if (nik.length <= 6) return '•'.repeat(nik.length)

  return `${nik.slice(0, 6)}${'•'.repeat(Math.max(0, nik.length - 6))}`
}

export const fetchRegions = async (endpoint: string, signal?: AbortSignal): Promise<Region[]> => {
  const response = await fetch(`${REGION_API}/${endpoint}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch region data: ${response.status}`)
  }

  const result = (await response.json()) as RegionResponse

  return result.data ?? []
}

export const validateProfileForm = (formData: ProfileData): ProfileErrors => {
  const nextErrors: ProfileErrors = {}

  if (!formData.fullName.trim()) {
    nextErrors.fullName = 'Nama lengkap wajib diisi.'
  }

  if (!formData.email.trim()) {
    nextErrors.email = 'Email wajib diisi.'
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
    nextErrors.email = 'Format email tidak valid.'
  }

  if (!/^8\d{9,11}$/.test(formData.phoneNumber)) {
    nextErrors.phoneNumber = 'Nomor HP harus diawali 8 dan terdiri dari 10–12 digit.'
  }

  if (!formData.birthPlace.trim()) {
    nextErrors.birthPlace = 'Tempat lahir wajib diisi.'
  }

  if (!formData.birthDate) {
    nextErrors.birthDate = 'Tanggal lahir wajib diisi.'
  }

  if (!formData.gender) {
    nextErrors.gender = 'Jenis kelamin wajib dipilih.'
  }

  if (!formData.provinceCode) {
    nextErrors.provinceCode = 'Provinsi wajib dipilih.'
  }

  if (!formData.regencyCode) {
    nextErrors.regencyCode = 'Kabupaten / Kota wajib dipilih.'
  }

  if (!formData.districtCode) {
    nextErrors.districtCode = 'Kecamatan wajib dipilih.'
  }

  if (!formData.villageCode) {
    nextErrors.villageCode = 'Kelurahan / Desa wajib dipilih.'
  }

  if (!formData.address.trim()) {
    nextErrors.address = 'Alamat lengkap wajib diisi.'
  } else if (formData.address.trim().length < 10) {
    nextErrors.address = 'Alamat lengkap terlalu singkat.'
  }

  if (!formData.postalCode) {
    nextErrors.postalCode = 'Kode pos wajib diisi.'
  } else if (!/^\d{5}$/.test(formData.postalCode)) {
    nextErrors.postalCode = 'Kode pos harus terdiri dari 5 digit.'
  }

  if (formData.graduationYear) {
    const graduationYear = Number(formData.graduationYear)
    const maxYear = new Date().getFullYear() + 10

    if (!/^\d{4}$/.test(formData.graduationYear) || graduationYear < 1950 || graduationYear > maxYear) {
      nextErrors.graduationYear = 'Masukkan tahun lulus yang valid.'
    }
  }

  return nextErrors
}
