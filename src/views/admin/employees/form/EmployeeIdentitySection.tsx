'use client'

import { useEffect, useRef, useState } from 'react'

import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import Divider from '@mui/material/Divider'
import Typography from '@mui/material/Typography'
import MenuItem from '@mui/material/MenuItem'
import InputAdornment from '@mui/material/InputAdornment'
import CircularProgress from '@mui/material/CircularProgress'

import CustomTextField from '@core/components/mui/TextField'
import AppReactDatepicker from '@/libs/styles/AppReactDatepicker'

type Props = {
  mode: 'create' | 'edit'
  employeeId?: string
  form: any
}

type Region = {
  code: string
  name: string
}

type RegionResponse = {
  data: Region[]
}

const REGION_API = '/api/regions'

const fetchRegions = async (
  endpoint: string,
  signal?: AbortSignal
): Promise<Region[]> => {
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

const EmployeeIdentitySection = ({ mode, form }: Props) => {
  const { values, errors, updateField, clearError, setFieldError, validateField } = form

  const [provinces, setProvinces] = useState<Region[]>([])
  const [regencies, setRegencies] = useState<Region[]>([])
  const [districts, setDistricts] = useState<Region[]>([])
  const [villages, setVillages] = useState<Region[]>([])

  const [loadingProvinces, setLoadingProvinces] = useState(false)
  const [loadingRegencies, setLoadingRegencies] = useState(false)
  const [loadingDistricts, setLoadingDistricts] = useState(false)
  const [loadingVillages, setLoadingVillages] = useState(false)

  const provincesControllerRef = useRef<AbortController | null>(null)
  const regenciesControllerRef = useRef<AbortController | null>(null)
  const districtsControllerRef = useRef<AbortController | null>(null)
  const villagesControllerRef = useRef<AbortController | null>(null)

  const normalizePhone = (value: string) => {
    let phone = value.replace(/\D/g, '')
    if (phone.startsWith('62')) phone = phone.slice(2)
    else if (phone.startsWith('0')) phone = phone.slice(1)
    return phone.slice(0, 12)
  }

  const formatPhone = (value: string) =>
    value.replace(/\D/g, '').replace(/(\d{4})(?=\d)/g, '$1 ').trim()

  useEffect(() => {
    const controller = new AbortController()
    provincesControllerRef.current = controller

    const loadProvinces = async () => {
      try {
        setLoadingProvinces(true)
        const data = await fetchRegions('provinces', controller.signal)
        if (!controller.signal.aborted) setProvinces(data)
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        if (!controller.signal.aborted) {
          setProvinces([])
          setFieldError('province', 'Gagal memuat data provinsi.')
        }
      } finally {
        if (!controller.signal.aborted) setLoadingProvinces(false)
      }
    }

    void loadProvinces()
    return () => {
      controller.abort()
      if (provincesControllerRef.current === controller) {
        provincesControllerRef.current = null
      }
    }
  }, [setFieldError])

  const handleProvinceChange = async (provinceCode: string) => {
    updateField('province', provinceCode)
    updateField('regency', '')
    updateField('district', '')
    updateField('village', '')
    updateField('postalCode', '')

    clearError('province')
    clearError('regency')
    clearError('district')
    clearError('village')

    setRegencies([])
    setDistricts([])
    setVillages([])
    regenciesControllerRef.current?.abort()

    if (!provinceCode) return

    const controller = new AbortController()
    regenciesControllerRef.current = controller

    try {
      setLoadingRegencies(true)
      const data = await fetchRegions(
        `regencies/${encodeURIComponent(provinceCode)}`,
        controller.signal
      )
      if (!controller.signal.aborted) setRegencies(data)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      if (!controller.signal.aborted) {
        setRegencies([])
        setFieldError('regency', 'Gagal memuat kabupaten / kota.')
      }
    } finally {
      if (!controller.signal.aborted) setLoadingRegencies(false)
    }
  }

  const handleRegencyChange = async (regencyCode: string) => {
    updateField('regency', regencyCode)
    updateField('district', '')
    updateField('village', '')
    updateField('postalCode', '')

    clearError('regency')
    clearError('district')
    clearError('village')

    setDistricts([])
    setVillages([])
    districtsControllerRef.current?.abort()

    if (!regencyCode) return

    const controller = new AbortController()
    districtsControllerRef.current = controller

    try {
      setLoadingDistricts(true)
      const data = await fetchRegions(
        `districts/${encodeURIComponent(regencyCode)}`,
        controller.signal
      )
      if (!controller.signal.aborted) setDistricts(data)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      if (!controller.signal.aborted) {
        setDistricts([])
        setFieldError('district', 'Gagal memuat kecamatan.')
      }
    } finally {
      if (!controller.signal.aborted) setLoadingDistricts(false)
    }
  }

  const handleDistrictChange = async (districtCode: string) => {
    updateField('district', districtCode)
    updateField('village', '')
    updateField('postalCode', '')

    clearError('district')
    clearError('village')

    setVillages([])
    villagesControllerRef.current?.abort()

    if (!districtCode) return

    const controller = new AbortController()
    villagesControllerRef.current = controller

    try {
      setLoadingVillages(true)
      const data = await fetchRegions(
        `villages/${encodeURIComponent(districtCode)}`,
        controller.signal
      )
      if (!controller.signal.aborted) setVillages(data)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      if (!controller.signal.aborted) {
        setVillages([])
        setFieldError('village', 'Gagal memuat kelurahan / desa.')
      }
    } finally {
      if (!controller.signal.aborted) setLoadingVillages(false)
    }
  }

  const selectedProvince = provinces.find(item => item.code === values.province)
  const selectedRegency = regencies.find(item => item.code === values.regency)
  const selectedDistrict = districts.find(item => item.code === values.district)
  const selectedVillage = villages.find(item => item.code === values.village)

  return (
    <Card>
      <CardHeader
        title='Identitas & Domisili Pegawai'
        subheader={
          mode === 'edit'
            ? 'Perbarui identitas pribadi, kontak, dan alamat domisili pegawai.'
            : 'Lengkapi identitas pribadi, kontak, dan alamat domisili pegawai.'
        }
      />

      <CardContent>
        <Grid container spacing={5}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              required
              label='Nama Lengkap'
              placeholder='Ahmad Fauzan'
              value={values.fullName}
              error={Boolean(errors.fullName)}
              helperText={errors.fullName || 'Gunakan nama sesuai identitas resmi.'}
              onChange={e => updateField('fullName', e.target.value)}
              onBlur={() => validateField('fullName', values.fullName)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-user' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Kode Pegawai (Opsional)'
              placeholder='PEG-2026-001'
              value={values.employeeCode}
              helperText='Kode unik internal pegawai jika tersedia.'
              onChange={e => updateField('employeeCode', e.target.value.toUpperCase())}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-barcode' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='NIK (Opsional)'
              placeholder='6372011508950001'
              value={values.nik}
              error={Boolean(errors.nik)}
              helperText={errors.nik || '16 digit nomor induk kependudukan.'}
              onChange={e =>
                updateField('nik', e.target.value.replace(/\D/g, '').slice(0, 16))
              }
              onBlur={() => validateField('nik', values.nik)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-id' />
                    </InputAdornment>
                  )
                },
                htmlInput: { inputMode: 'numeric', maxLength: 16 }
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Nomor HP (Opsional)'
              placeholder='8513 6373 842'
              value={formatPhone(values.phone)}
              error={Boolean(errors.phone)}
              helperText={errors.phone || 'Masukkan nomor tanpa 0. Contoh: 8513 6373 842.'}
              onChange={e => updateField('phone', normalizePhone(e.target.value))}
              onBlur={() => validateField('phone', values.phone)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <span className='font-semibold text-textPrimary'>+62</span>
                      <span className='text-divider mx-1.5'>|</span>
                      <i className='tabler-device-mobile' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <CustomTextField
              fullWidth
              label='Tempat Lahir (Opsional)'
              placeholder='Banjarbaru'
              value={values.birthPlace}
              helperText='Kota atau kabupaten tempat lahir.'
              onChange={e => updateField('birthPlace', e.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-map-pin' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <AppReactDatepicker
              selected={values.birthDate}
              onChange={(date: Date | null) => {
                updateField('birthDate', date)
                validateField('birthDate', date)
              }}
              maxDate={new Date()}
              placeholderText='DD/MM/YYYY'
              dateFormat='dd/MM/yyyy'
              showMonthDropdown
              showYearDropdown
              dropdownMode='select'
              customInput={
                <CustomTextField
                  fullWidth
                  label='Tanggal Lahir (Opsional)'
                  placeholder='DD/MM/YYYY'
                  error={Boolean(errors.birthDate)}
                  helperText={errors.birthDate || 'Tanggal lahir pegawai.'}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position='start'>
                          <i className='tabler-calendar' />
                        </InputAdornment>
                      )
                    }
                  }}
                />
              }
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <CustomTextField
              select
              fullWidth
              label='Jenis Kelamin (Opsional)'
              value={values.gender}
              helperText='Pilih jenis kelamin pegawai.'
              onChange={e => updateField('gender', e.target.value)}
            >
              <MenuItem value=''>Pilih jenis kelamin</MenuItem>
              <MenuItem value='MALE'>Laki-laki</MenuItem>
              <MenuItem value='FEMALE'>Perempuan</MenuItem>
            </CustomTextField>
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Divider />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              multiline
              minRows={2}
              label='Alamat Lengkap (Opsional)'
              placeholder='Jl. A. Yani No. 45, Banjarbaru...'
              value={values.address}
              helperText='Masukkan alamat lengkap jika tersedia.'
              onChange={e => updateField('address', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label='Provinsi (Opsional)'
              value={values.province}
              disabled={loadingProvinces}
              error={Boolean(errors.province)}
              helperText={errors.province || 'Pilih provinsi domisili.'}
              onChange={e => void handleProvinceChange(e.target.value)}
              slotProps={{ select: { displayEmpty: true } }}
            >
              <MenuItem value=''>
                {loadingProvinces ? (
                  <div className='flex items-center gap-2'>
                    <CircularProgress size={16} />
                    Memuat provinsi...
                  </div>
                ) : (
                  'Pilih provinsi'
                )}
              </MenuItem>
              {provinces.map(province => (
                <MenuItem key={province.code} value={province.code}>
                  {province.name}
                </MenuItem>
              ))}
            </CustomTextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label='Kabupaten / Kota (Opsional)'
              value={values.regency}
              disabled={!values.province || loadingRegencies}
              error={Boolean(errors.regency)}
              helperText={
                errors.regency ||
                (!values.province
                  ? 'Pilih provinsi terlebih dahulu.'
                  : 'Pilih kabupaten atau kota.')
              }
              onChange={e => void handleRegencyChange(e.target.value)}
              slotProps={{ select: { displayEmpty: true } }}
            >
              <MenuItem value=''>
                {!values.province
                  ? 'Pilih provinsi terlebih dahulu'
                  : loadingRegencies
                    ? 'Memuat kabupaten/kota...'
                    : 'Pilih kabupaten/kota'}
              </MenuItem>
              {regencies.map(regency => (
                <MenuItem key={regency.code} value={regency.code}>
                  {regency.name}
                </MenuItem>
              ))}
            </CustomTextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label='Kecamatan (Opsional)'
              value={values.district}
              disabled={!values.regency || loadingDistricts}
              error={Boolean(errors.district)}
              helperText={
                errors.district ||
                (!values.regency
                  ? 'Pilih kabupaten/kota terlebih dahulu.'
                  : 'Pilih kecamatan.')
              }
              onChange={e => void handleDistrictChange(e.target.value)}
              slotProps={{ select: { displayEmpty: true } }}
            >
              <MenuItem value=''>
                {!values.regency
                  ? 'Pilih kabupaten/kota terlebih dahulu'
                  : loadingDistricts
                    ? 'Memuat kecamatan...'
                    : 'Pilih kecamatan'}
              </MenuItem>
              {districts.map(district => (
                <MenuItem key={district.code} value={district.code}>
                  {district.name}
                </MenuItem>
              ))}
            </CustomTextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label='Kelurahan / Desa (Opsional)'
              value={values.village}
              disabled={!values.district || loadingVillages}
              error={Boolean(errors.village)}
              helperText={
                errors.village ||
                (!values.district
                  ? 'Pilih kecamatan terlebih dahulu.'
                  : 'Pilih kelurahan atau desa.')
              }
              onChange={e => {
                updateField('village', e.target.value)
                clearError('village')
              }}
              slotProps={{ select: { displayEmpty: true } }}
            >
              <MenuItem value=''>
                {!values.district
                  ? 'Pilih kecamatan terlebih dahulu'
                  : loadingVillages
                    ? 'Memuat kelurahan/desa...'
                    : 'Pilih kelurahan/desa'}
              </MenuItem>
              {villages.map(village => (
                <MenuItem key={village.code} value={village.code}>
                  {village.name}
                </MenuItem>
              ))}
            </CustomTextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Kode Pos (Opsional)'
              placeholder='70711'
              value={values.postalCode}
              helperText='Kode pos sesuai alamat domisili.'
              onChange={e =>
                updateField('postalCode', e.target.value.replace(/\D/g, '').slice(0, 5))
              }
              slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 5 } }}
            />
          </Grid>

          {(selectedProvince ||
            selectedRegency ||
            selectedDistrict ||
            selectedVillage) && (
            <Grid size={{ xs: 12 }}>
              <div className='p-3 rounded-lg border border-primary/15 bg-primary/[0.04]'>
                <Typography variant='caption' color='text.secondary'>
                  Wilayah yang dipilih
                </Typography>
                <Typography variant='body2' className='font-medium'>
                  {[
                    selectedVillage?.name,
                    selectedDistrict?.name,
                    selectedRegency?.name,
                    selectedProvince?.name
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </Typography>
              </div>
            </Grid>
          )}
        </Grid>
      </CardContent>
    </Card>
  )
}

export default EmployeeIdentitySection
