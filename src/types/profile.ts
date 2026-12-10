export type Region = {
  code: string
  name: string
}

export type RegionResponse = {
  data: Region[]
  meta?: {
    administrative_area_level?: number
    updated_at?: string
  }
}

export type ProfileData = {
  fullName: string
  username: string
  email: string
  phoneNumber: string
  nik: string
  nip: string;
  birthPlace: string
  birthDate: Date | null
  gender: string

  provinceCode: string
  provinceName: string
  regencyCode: string
  regencyName: string
  districtCode: string
  districtName: string
  villageCode: string
  villageName: string

  address: string
  postalCode: string

  education: string
  institution: string
  graduationYear: string
}

export type ProfileApiPayload = Omit<ProfileData, 'birthDate'> & {
  birthDate: string | null
  avatarUrl?: string
}

export type ProfileErrors = Record<string, string>

export const MAX_IMAGE_SIZE = 3 * 1024 * 1024
export const REGION_API = '/api/regions'
export const PROFILE_API = '/api/account/profile'
export const DEFAULT_AVATAR = '/images/avatars/default.png'

export const EDUCATION_OPTIONS = [
  { value: 'sd', label: 'SD / Sederajat' },
  { value: 'smp', label: 'SMP / Sederajat' },
  { value: 'sma', label: 'SMA / SMK / Sederajat' },
  { value: 'd1', label: 'D1' },
  { value: 'd2', label: 'D2' },
  { value: 'd3', label: 'D3' },
  { value: 'd4', label: 'D4' },
  { value: 's1', label: 'S1' },
  { value: 's2', label: 'S2' },
  { value: 's3', label: 'S3' }
] as const

export const EMPTY_PROFILE_DATA: ProfileData = {
  fullName: '',
  username: '',
  email: '',
  phoneNumber: '',
  nik: '',
  nip: '',
  birthPlace: '',
  birthDate: null,
  gender: '',

  provinceCode: '',
  provinceName: '',
  regencyCode: '',
  regencyName: '',
  districtCode: '',
  districtName: '',
  villageCode: '',
  villageName: '',

  address: '',
  postalCode: '',

  education: '',
  institution: '',
  graduationYear: ''
}
