'use client'

import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import Divider from '@mui/material/Divider'
import Typography from '@mui/material/Typography'
import MenuItem from '@mui/material/MenuItem'
import Chip from '@mui/material/Chip'
import Autocomplete from '@mui/material/Autocomplete'
import InputAdornment from '@mui/material/InputAdornment'
import CircularProgress from '@mui/material/CircularProgress'

import CustomTextField from '@core/components/mui/TextField'
import AppReactDatepicker from '@/libs/styles/AppReactDatepicker'

import type { UseInstructorFormReturn } from '@/hooks/instructor/useInstructorForm'

type Props = {
  form: UseInstructorFormReturn
}

const DEFAULT_RELIGION_OPTIONS = [
  'ISLAM',
  'KRISTEN',
  'KATOLIK',
  'HINDU',
  'BUDDHA',
  'KONGHUCU'
]

const RELIGION_LABELS: Record<string, string> = {
  ISLAM: 'Islam',
  KRISTEN: 'Kristen',
  KATOLIK: 'Katolik',
  HINDU: 'Hindu',
  BUDDHA: 'Buddha',
  BUDHA: 'Buddha',
  KONGHUCU: 'Konghucu',
  KEPERCAYAAN: 'Kepercayaan Terhadap Tuhan YME',
  LAINNYA: 'Lainnya'
}

const formatReligionLabel = (value: string) => {
  const key = value.trim().toUpperCase()
  if (RELIGION_LABELS[key]) return RELIGION_LABELS[key]

  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase()
}

const normalizePhone = (value: string) => {
  let phone = value.replace(/\D/g, '')
  if (phone.startsWith('62')) phone = phone.slice(2)
  else if (phone.startsWith('0')) phone = phone.slice(1)

  return phone.slice(0, 12)
}

const formatPhone = (value: string) =>
  value
    .replace(/\D/g, '')
    .replace(/(\d{4})(?=\d)/g, '$1 ')
    .trim()

const RequiredMark = () => (
  <span className='text-error font-semibold ms-0.5' aria-hidden='true'>
    *
  </span>
)

const OptionalLabel = () => (
  <span className='text-textDisabled text-xs font-normal'>(optional)</span>
)

const ErrorMessage = ({ message }: { message?: string }) => {
  if (!message) return null

  return (
    <div className='flex items-center gap-1.5 text-error text-xs mt-1.5'>
      <i className='tabler-alert-circle text-sm' />
      <span>{message}</span>
    </div>
  )
}

const SectionHeader = ({
                         icon,
                         title,
                         description
                       }: {
  icon: string
  title: string
  description: string
}) => (
  <div className='flex items-start gap-3'>
    <div className='flex items-center justify-center bs-10 is-10 rounded-lg bg-primary/10 text-primary shrink-0'>
      <i className={`${icon} text-xl`} />
    </div>

    <div className='min-is-0'>
      <Typography variant='subtitle1' className='font-semibold'>
        {title}
      </Typography>

      <Typography variant='body2' color='text.secondary'>
        {description}
      </Typography>
    </div>
  </div>
)

const InstructorInformation = ({ form }: Props) => {
  const {
    mode,
    values,
    errors,
    setErrors,
    updateField,
    expertiseOptions,
    religionOptions = DEFAULT_RELIGION_OPTIONS,
    provinces,
    regencies,
    districts,
    villages,
    loadingProvinces,
    loadingRegencies,
    loadingDistricts,
    loadingVillages,
    handleProvinceChange,
    handleRegencyChange,
    handleDistrictChange
  } = form

  const selectedProvince = provinces.find(item => item.code === values.province)
  const selectedRegency = regencies.find(item => item.code === values.regency)
  const selectedDistrict = districts.find(item => item.code === values.district)
  const selectedVillage = villages.find(item => item.code === values.village)

  const validateName = (value: string) => {
    if (!value.trim()) return 'Nama lengkap wajib diisi.'
    if (value.trim().length < 3) return 'Nama lengkap minimal 3 karakter.'
    if (!/^[a-zA-ZÀ-ÿ\s.'-]+$/.test(value)) {
      return 'Nama hanya boleh berisi huruf dan karakter nama yang valid.'
    }

    return ''
  }

  const validateNik = (value: string) => {
    if (!value) return ''
    if (!/^\d{16}$/.test(value)) return 'NIK harus terdiri dari 16 digit.'

    return ''
  }

  const validatePhone = (value: string) => {
    if (!value) return ''
    const phone = normalizePhone(value)
    if (!/^8\d{9,11}$/.test(phone)) {
      return 'Nomor HP tidak valid. Contoh: 8513 6373 842.'
    }

    return ''
  }

  const validateBirthDate = (value: Date | null) => {
    if (!value) return ''
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (value > today) return 'Tanggal lahir tidak boleh melebihi hari ini.'

    return ''
  }

  const validateYear = (value: string) => {
    if (!value) return ''
    if (!/^\d{4}$/.test(value)) return 'Tahun harus terdiri dari 4 digit.'
    const year = Number(value)
    const currentYear = new Date().getFullYear()
    if (year < 1950 || year > currentYear) {
      return `Tahun harus berada antara 1950 dan ${currentYear}.`
    }

    return ''
  }

  const validateExperience = (value: string) => {
    if (!value) return ''
    const experience = Number(value)
    if (!Number.isInteger(experience) || experience < 0) {
      return 'Pengalaman harus berupa angka 0 atau lebih.'
    }
    if (experience > 60) {
      return 'Pengalaman tidak boleh lebih dari 60 tahun.'
    }

    return ''
  }

  const validateField = (
    field: 'fullName' | 'nik' | 'phone' | 'birthDate' | 'graduationYear' | 'experienceYears'
  ) => {
    let error = ''
    if (field === 'fullName') error = validateName(values.fullName)
    else if (field === 'nik') error = validateNik(values.nik)
    else if (field === 'phone') error = validatePhone(values.phone)
    else if (field === 'birthDate') error = validateBirthDate(values.birthDate)
    else if (field === 'graduationYear') error = validateYear(values.graduationYear)
    else if (field === 'experienceYears') error = validateExperience(values.experienceYears)

    setErrors(prev => ({ ...prev, [field]: error || undefined }))
  }

  return (
    <Card>
      <CardHeader
        title='Data Pelatih'
        subheader={
          mode === 'edit'
            ? 'Perbarui identitas, kontak, dan profil profesional pelatih.'
            : 'Lengkapi identitas, kontak, dan profil profesional pelatih.'
        }
      />

      <CardContent>
        <Grid container spacing={6}>
          {/* ==================================================
              IDENTITAS
          ================================================== */}

          <Grid size={{ xs: 12 }}>
            <SectionHeader
              icon='tabler-user-circle'
              title='Identitas Pribadi'
              description='Informasi dasar mengenai identitas tenaga pelatih.'
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Divider />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label={
                <>
                  Nama Lengkap <RequiredMark />
                </>
              }
              placeholder='Ahmad Fauzan'
              value={values.fullName}
              onChange={event => updateField('fullName', event.target.value)}
              onBlur={() => validateField('fullName')}
              error={Boolean(errors.fullName)}
              helperText={errors.fullName || 'Gunakan nama sesuai identitas resmi.'}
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
            <ErrorMessage message={errors.fullName} />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label={
                <>
                  NIK <OptionalLabel />
                </>
              }
              placeholder='6372011508950001'
              value={values.nik}
              onChange={event =>
                updateField('nik', event.target.value.replace(/\D/g, '').slice(0, 16))
              }
              onBlur={() => validateField('nik')}
              error={Boolean(errors.nik)}
              helperText={errors.nik || 'NIK terdiri dari 16 digit.'}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-id' />
                    </InputAdornment>
                  )
                },
                htmlInput: {
                  inputMode: 'numeric',
                  maxLength: 16
                }
              }}
            />
            <ErrorMessage message={errors.nik} />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label={
                <>
                  Tempat Lahir <OptionalLabel />
                </>
              }
              placeholder='Banjarbaru'
              value={values.birthPlace}
              onChange={event => updateField('birthPlace', event.target.value)}
              helperText='Kota atau kabupaten tempat lahir.'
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

          <Grid size={{ xs: 12, sm: 6 }}>
            <AppReactDatepicker
              selected={values.birthDate}
              onChange={(date: Date | null) => {
                updateField('birthDate', date)
                setErrors(prev => ({
                  ...prev,
                  birthDate: validateBirthDate(date) || undefined
                }))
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
                  label={
                    <>
                      Tanggal Lahir <OptionalLabel />
                    </>
                  }
                  placeholder='DD/MM/YYYY'
                  error={Boolean(errors.birthDate)}
                  helperText={errors.birthDate || 'Tanggal lahir pelatih.'}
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
            <ErrorMessage message={errors.birthDate} />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label={
                <>
                  Jenis Kelamin <OptionalLabel />
                </>
              }
              value={values.gender}
              onChange={event => updateField('gender', event.target.value)}
              helperText='Pilih jenis kelamin pelatih.'
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-gender-bigender' />
                    </InputAdornment>
                  )
                }
              }}
            >
              <MenuItem value=''>Pilih jenis kelamin</MenuItem>
              <MenuItem value='male'>Laki-laki</MenuItem>
              <MenuItem value='female'>Perempuan</MenuItem>
            </CustomTextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label={
                <>
                  Agama <OptionalLabel />
                </>
              }
              value={values.religion ?? ''}
              onChange={event => updateField('religion', event.target.value)}
              helperText='Pilih agama sesuai identitas resmi.'
              slotProps={{
                select: { displayEmpty: true },
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-book' />
                    </InputAdornment>
                  )
                }
              }}
            >
              <MenuItem value=''>Pilih agama</MenuItem>
              {religionOptions.map(religion => (
                <MenuItem key={religion} value={religion}>
                  {formatReligionLabel(religion)}
                </MenuItem>
              ))}
            </CustomTextField>
          </Grid>

          {/* ==================================================
              KONTAK & DOMISILI
          ================================================== */}

          <Grid size={{ xs: 12 }}>
            <div className='mts-2'>
              <SectionHeader
                icon='tabler-map-2'
                title='Kontak & Domisili'
                description='Informasi komunikasi dan tempat tinggal pelatih.'
              />
            </div>
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Divider />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label={
                <>
                  Nomor HP <OptionalLabel />
                </>
              }
              placeholder='8513 6373 842'
              value={formatPhone(values.phone)}
              onChange={event => updateField('phone', normalizePhone(event.target.value))}
              onBlur={() => validateField('phone')}
              error={Boolean(errors.phone)}
              helperText={
                errors.phone || 'Masukkan nomor tanpa 0. Contoh: 8513 6373 842.'
              }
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
            <ErrorMessage message={errors.phone} />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              multiline
              minRows={3}
              label={
                <>
                  Alamat Lengkap <OptionalLabel />
                </>
              }
              placeholder='Jl. A. Yani No. 45, Banjarbaru...'
              value={values.address}
              onChange={event => updateField('address', event.target.value)}
              helperText='Masukkan alamat lengkap jika tersedia.'
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment
                      position='start'
                      sx={{ alignSelf: 'flex-start', mt: 1 }}
                    >
                      <i className='tabler-map-pin' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label={
                <>
                  Provinsi <OptionalLabel />
                </>
              }
              value={values.province}
              onChange={event => void handleProvinceChange(event.target.value)}
              error={Boolean(errors.province)}
              disabled={loadingProvinces}
              helperText={errors.province || 'Pilih provinsi domisili.'}
              slotProps={{
                select: { displayEmpty: true },
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-map-2' />
                    </InputAdornment>
                  )
                }
              }}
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
            <ErrorMessage message={errors.province} />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label={
                <>
                  Kabupaten / Kota <OptionalLabel />
                </>
              }
              value={values.regency}
              onChange={event => void handleRegencyChange(event.target.value)}
              disabled={!values.province || loadingRegencies}
              error={Boolean(errors.regency)}
              helperText={
                errors.regency ||
                (!values.province
                  ? 'Pilih provinsi terlebih dahulu.'
                  : 'Pilih kabupaten atau kota.')
              }
              slotProps={{
                select: { displayEmpty: true },
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-building-community' />
                    </InputAdornment>
                  )
                }
              }}
            >
              <MenuItem value=''>
                {!values.province
                  ? 'Pilih provinsi terlebih dahulu'
                  : loadingRegencies
                    ? (
                      <div className='flex items-center gap-2'>
                        <CircularProgress size={16} />
                        Memuat kabupaten/kota...
                      </div>
                    )
                    : 'Pilih kabupaten/kota'}
              </MenuItem>

              {regencies.map(regency => (
                <MenuItem key={regency.code} value={regency.code}>
                  {regency.name}
                </MenuItem>
              ))}
            </CustomTextField>
            <ErrorMessage message={errors.regency} />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label={
                <>
                  Kecamatan <OptionalLabel />
                </>
              }
              value={values.district}
              onChange={event => void handleDistrictChange(event.target.value)}
              disabled={!values.regency || loadingDistricts}
              error={Boolean(errors.district)}
              helperText={
                errors.district ||
                (!values.regency
                  ? 'Pilih kabupaten/kota terlebih dahulu.'
                  : 'Pilih kecamatan.')
              }
              slotProps={{
                select: { displayEmpty: true },
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-map-pin' />
                    </InputAdornment>
                  )
                }
              }}
            >
              <MenuItem value=''>
                {!values.regency
                  ? 'Pilih kabupaten/kota terlebih dahulu'
                  : loadingDistricts
                    ? (
                      <div className='flex items-center gap-2'>
                        <CircularProgress size={16} />
                        Memuat kecamatan...
                      </div>
                    )
                    : 'Pilih kecamatan'}
              </MenuItem>

              {districts.map(district => (
                <MenuItem key={district.code} value={district.code}>
                  {district.name}
                </MenuItem>
              ))}
            </CustomTextField>
            <ErrorMessage message={errors.district} />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label={
                <>
                  Kelurahan / Desa <OptionalLabel />
                </>
              }
              value={values.village}
              onChange={event => updateField('village', event.target.value)}
              disabled={!values.district || loadingVillages}
              error={Boolean(errors.village)}
              helperText={
                errors.village ||
                (!values.district
                  ? 'Pilih kecamatan terlebih dahulu.'
                  : 'Pilih kelurahan atau desa.')
              }
              slotProps={{
                select: { displayEmpty: true },
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-home-2' />
                    </InputAdornment>
                  )
                }
              }}
            >
              <MenuItem value=''>
                {!values.district
                  ? 'Pilih kecamatan terlebih dahulu'
                  : loadingVillages
                    ? (
                      <div className='flex items-center gap-2'>
                        <CircularProgress size={16} />
                        Memuat kelurahan/desa...
                      </div>
                    )
                    : 'Pilih kelurahan/desa'}
              </MenuItem>

              {villages.map(village => (
                <MenuItem key={village.code} value={village.code}>
                  {village.name}
                </MenuItem>
              ))}
            </CustomTextField>
            <ErrorMessage message={errors.village} />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label={
                <>
                  Kode Pos <OptionalLabel />
                </>
              }
              placeholder='70711'
              value={values.postalCode}
              onChange={event =>
                updateField('postalCode', event.target.value.replace(/\D/g, '').slice(0, 5))
              }
              helperText='Kode pos sesuai alamat domisili.'
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-mailbox' />
                    </InputAdornment>
                  )
                },
                htmlInput: {
                  inputMode: 'numeric',
                  maxLength: 5
                }
              }}
            />
          </Grid>

          {(selectedProvince ||
            selectedRegency ||
            selectedDistrict ||
            selectedVillage) && (
            <Grid size={{ xs: 12 }}>
              <div className='flex items-center gap-3 p-3 rounded-lg border border-primary/15 bg-primary/[0.04]'>
                <div className='flex items-center justify-center bs-10 is-10 rounded-lg bg-primary/10 text-primary shrink-0'>
                  <i className='tabler-map-2 text-lg' />
                </div>

                <div className='min-is-0 flex-1'>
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

                <i className='tabler-circle-check text-success text-xl' />
              </div>
            </Grid>
          )}

          {/* ==================================================
              PROFESIONAL
          ================================================== */}

          <Grid size={{ xs: 12 }}>
            <div className='mts-2'>
              <SectionHeader
                icon='tabler-briefcase'
                title='Profil Profesional'
                description='Informasi pendidikan, pengalaman, dan kompetensi profesional pelatih.'
              />
            </div>
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Divider />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label={
                <>
                  Pendidikan Terakhir <OptionalLabel />
                </>
              }
              value={values.education}
              onChange={event => updateField('education', event.target.value)}
              helperText='Pendidikan formal terakhir.'
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-school' />
                    </InputAdornment>
                  )
                }
              }}
            >
              <MenuItem value=''>Pilih pendidikan</MenuItem>
              <MenuItem value='sma'>SMA / Sederajat</MenuItem>
              <MenuItem value='d3'>Diploma (D3)</MenuItem>
              <MenuItem value='d4'>Diploma (D4)</MenuItem>
              <MenuItem value='s1'>Sarjana (S1)</MenuItem>
              <MenuItem value='s2'>Magister (S2)</MenuItem>
              <MenuItem value='s3'>Doktor (S3)</MenuItem>
            </CustomTextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label={
                <>
                  Institusi Pendidikan <OptionalLabel />
                </>
              }
              placeholder='Universitas Lambung Mangkurat'
              value={values.institution}
              onChange={event => updateField('institution', event.target.value)}
              helperText='Nama sekolah, kampus, atau lembaga pendidikan.'
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-building-bank' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label={
                <>
                  Program Studi / Jurusan <OptionalLabel />
                </>
              }
              placeholder='Teknik Informatika'
              value={values.major}
              onChange={event => updateField('major', event.target.value)}
              helperText='Program studi atau bidang pendidikan.'
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label={
                <>
                  Tahun Lulus <OptionalLabel />
                </>
              }
              placeholder='2020'
              value={values.graduationYear}
              onChange={event =>
                updateField('graduationYear', event.target.value.replace(/\D/g, '').slice(0, 4))
              }
              onBlur={() => validateField('graduationYear')}
              error={Boolean(errors.graduationYear)}
              helperText={errors.graduationYear || 'Contoh: 2020.'}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-calendar' />
                    </InputAdornment>
                  )
                },
                htmlInput: {
                  inputMode: 'numeric',
                  maxLength: 4
                }
              }}
            />
            <ErrorMessage message={errors.graduationYear} />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label={
                <>
                  Jabatan / Profesi <OptionalLabel />
                </>
              }
              placeholder='Senior Web Developer'
              value={values.position}
              onChange={event => updateField('position', event.target.value)}
              helperText='Jabatan atau profesi utama saat ini.'
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-id-badge-2' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              type='number'
              label={
                <>
                  Pengalaman Profesional <OptionalLabel />
                </>
              }
              placeholder='5'
              value={values.experienceYears}
              onChange={event => updateField('experienceYears', event.target.value)}
              onBlur={() => validateField('experienceYears')}
              error={Boolean(errors.experienceYears)}
              helperText={errors.experienceYears || 'Lama pengalaman profesional.'}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-clock-hour-4' />
                    </InputAdornment>
                  ),
                  endAdornment: <InputAdornment position='end'>tahun</InputAdornment>
                },
                htmlInput: {
                  min: 0,
                  max: 60,
                  inputMode: 'numeric'
                }
              }}
            />
            <ErrorMessage message={errors.experienceYears} />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              multiline
              minRows={3}
              label={
                <>
                  Spesialisasi <OptionalLabel />
                </>
              }
              placeholder='Jelaskan bidang spesialisasi atau kompetensi utama pelatih...'
              value={values.specialization}
              onChange={event => updateField('specialization', event.target.value)}
              helperText='Jelaskan fokus kompetensi profesional pelatih.'
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment
                      position='start'
                      sx={{ alignSelf: 'flex-start', mt: 1 }}
                    >
                      <i className='tabler-sparkles' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>

          {/* ==================================================
              KEAHLIAN
          ================================================== */}

          <Grid size={{ xs: 12 }}>
            <Autocomplete
              multiple
              options={expertiseOptions}
              value={values.selectedExpertise}
              onChange={(_, value) => updateField('selectedExpertise', value)}
              getOptionLabel={option => option.name}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              filterSelectedOptions
              renderTags={(value, getTagProps) =>
                value.map((option, index) => (
                  <Chip
                    {...getTagProps({ index })}
                    key={option.id}
                    label={option.name}
                    size='small'
                    color='primary'
                    variant='tonal'
                  />
                ))
              }
              renderOption={(props, option) => (
                <li {...props} key={option.id}>
                  <div className='flex items-center gap-2.5'>
                    <div className='flex items-center justify-center bs-8 is-8 rounded-lg bg-primary/10 text-primary'>
                      <i className='tabler-sparkles' />
                    </div>

                    <Typography variant='body2'>{option.name}</Typography>
                  </div>
                </li>
              )}
              renderInput={params => (
                <CustomTextField
                  {...params}
                  label={
                    <>
                      Keahlian <OptionalLabel />
                    </>
                  }
                  placeholder={
                    values.selectedExpertise.length ? '' : 'Cari dan pilih keahlian'
                  }
                  helperText='Keahlian digunakan untuk klasifikasi kompetensi dan pencarian pelatih.'
                  slotProps={{
                    input: {
                      ...params.InputProps,
                      startAdornment: (
                        <>
                          <InputAdornment position='start'>
                            <i className='tabler-search' />
                          </InputAdornment>
                          {params.InputProps.startAdornment}
                        </>
                      )
                    }
                  }}
                />
              )}
            />
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  )
}

export default InstructorInformation
