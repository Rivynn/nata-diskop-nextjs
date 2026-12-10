'use client'

import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import CircularProgress from '@mui/material/CircularProgress'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import InputAdornment from '@mui/material/InputAdornment'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
import type { UseParticipantProfileFormReturn } from '@/hooks/participant/useParticipantProfileForm'

type Props = {
  form: UseParticipantProfileFormReturn
}

const formatDateInput = (date: Date | null) => {
  if (!date || Number.isNaN(date.getTime())) return ''
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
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

const SectionSubHeader = ({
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

const ParticipantPersonalCard = ({ form }: Props) => {
  const {
    values,
    errors,
    setErrors,
    updateField,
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
    handleDistrictChange,
    handleVillageChange
  } = form

  const selectedProvince = provinces.find(p => p.code === values.province)
  const selectedRegency = regencies.find(r => r.code === values.regency)
  const selectedDistrict = districts.find(d => d.code === values.district)
  const selectedVillage = villages.find(v => v.code === values.village)

  const validateNik = (nik: string) => {
    if (nik && nik.length !== 16) return 'NIK harus terdiri dari 16 digit.'
    return ''
  }

  const validateBirthDate = (raw: string) => {
    if (!raw) return ''
    const selected = new Date(raw)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (Number.isNaN(selected.getTime())) return 'Format tanggal lahir tidak valid.'
    if (selected > today) return 'Tanggal lahir tidak boleh melebihi hari ini.'
    return ''
  }

  const handleNikChange = (raw: string) => {
    const nik = raw.replace(/\D/g, '').slice(0, 16)
    updateField('nik', nik)
    setErrors(prev => ({ ...prev, nik: validateNik(nik) || undefined }))
  }

  const handleBirthDateChange = (raw: string) => {
    const errMsg = validateBirthDate(raw)
    setErrors(prev => ({ ...prev, birthDate: errMsg || undefined }))
    if (!raw) {
      updateField('birthDate', null)
      return
    }
    const parsed = new Date(raw)
    if (!Number.isNaN(parsed.getTime())) {
      updateField('birthDate', parsed)
    }
  }

  const handlePhoneChange = (raw: string) => {
    const clean = normalizePhone(raw)
    updateField('phone', clean)
    if (clean && !/^8\d{9,11}$/.test(clean)) {
      setErrors(prev => ({
        ...prev,
        phone: 'Nomor HP tidak valid. Contoh: 8513 6373 842.'
      }))
    } else {
      setErrors(prev => ({ ...prev, phone: undefined }))
    }
  }

  return (
    <Card>
      <CardHeader
        title='Data Pribadi & Domisili'
        subheader='Lengkapi identitas pribadi, kontak, serta wilayah domisili peserta secara bertahap.'
      />

      <CardContent>
        <Grid container spacing={6}>
          {/* ==================================================
              IDENTITAS PRIBADI
          ================================================== */}
          <Grid size={{ xs: 12 }}>
            <SectionSubHeader
              icon='tabler-user-circle'
              title='Identitas Pribadi'
              description='Informasi dasar mengenai identitas peserta.'
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Divider />
          </Grid>

          {/* NIK */}
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='NIK'
              placeholder='6372011508950001'
              value={values.nik}
              onChange={event => handleNikChange(event.target.value)}
              error={Boolean(errors.nik)}
              helperText={errors.nik || 'Opsional. NIK harus terdiri dari 16 digit.'}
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
          </Grid>

          {/* Nama Lengkap */}
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label={
                <>
                  Nama Lengkap <RequiredMark />
                </>
              }
              placeholder='Nama lengkap peserta'
              value={values.fullName}
              onChange={event => updateField('fullName', event.target.value)}
              error={Boolean(errors.fullName)}
              helperText={errors.fullName || 'Gunakan nama lengkap sesuai identitas resmi.'}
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

          {/* Tempat Lahir */}
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Tempat Lahir'
              placeholder='Banjarbaru'
              value={values.birthPlace}
              onChange={event => updateField('birthPlace', event.target.value)}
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

          {/* Tanggal Lahir */}
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              type='date'
              label='Tanggal Lahir'
              value={formatDateInput(values.birthDate)}
              onChange={event => handleBirthDateChange(event.target.value)}
              error={Boolean(errors.birthDate)}
              helperText={errors.birthDate}
              slotProps={{
                inputLabel: { shrink: true },
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-calendar' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>

          {/* Jenis Kelamin */}
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label='Jenis Kelamin'
              value={values.gender}
              onChange={event => updateField('gender', event.target.value)}
              slotProps={{
                select: { displayEmpty: true },
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-gender-bigender' />
                    </InputAdornment>
                  )
                }
              }}
            >
              <MenuItem value=''>
                <span className='text-textDisabled'>Pilih jenis kelamin</span>
              </MenuItem>
              <MenuItem value='MALE'>Laki-laki</MenuItem>
              <MenuItem value='FEMALE'>Perempuan</MenuItem>
            </CustomTextField>
          </Grid>

          {/* Kewarganegaraan */}
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label='Kewarganegaraan'
              value={values.nationality}
              onChange={event => updateField('nationality', event.target.value)}
              slotProps={{
                select: { displayEmpty: true },
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-flag' />
                    </InputAdornment>
                  )
                }
              }}
            >
              <MenuItem value='Indonesia'>Indonesia</MenuItem>
              <MenuItem value='Malaysia'>Malaysia</MenuItem>
              <MenuItem value='Singapura'>Singapura</MenuItem>
              <MenuItem value='Brunei'>Brunei Darussalam</MenuItem>
              <MenuItem value='Lainnya'>Lainnya</MenuItem>
            </CustomTextField>
          </Grid>

          {/* Status Pernikahan */}
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label='Status Pernikahan'
              value={values.maritalStatus}
              onChange={event => updateField('maritalStatus', event.target.value)}
              slotProps={{
                select: { displayEmpty: true },
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-heart' />
                    </InputAdornment>
                  )
                }
              }}
            >
              <MenuItem value=''>
                <span className='text-textDisabled'>Pilih status</span>
              </MenuItem>
              <MenuItem value='SINGLE'>Belum Menikah</MenuItem>
              <MenuItem value='MARRIED'>Menikah</MenuItem>
              <MenuItem value='DIVORCED'>Cerai</MenuItem>
              <MenuItem value='WIDOWED'>Duda / Janda</MenuItem>
            </CustomTextField>
          </Grid>

          {/* Agama */}
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label='Agama'
              value={values.religion}
              onChange={event => updateField('religion', event.target.value)}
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
              <MenuItem value=''>
                <span className='text-textDisabled'>Pilih agama</span>
              </MenuItem>
              <MenuItem value='ISLAM'>Islam</MenuItem>
              <MenuItem value='KRISTEN'>Kristen</MenuItem>
              <MenuItem value='KATOLIK'>Katolik</MenuItem>
              <MenuItem value='HINDU'>Hindu</MenuItem>
              <MenuItem value='BUDDHA'>Buddha</MenuItem>
              <MenuItem value='KONGHUCU'>Konghucu</MenuItem>
            </CustomTextField>
          </Grid>

          {/* ==================================================
              KONTAK & DOMISILI BERTAHAP
          ================================================== */}
          <Grid size={{ xs: 12 }}>
            <div className='mts-2'>
              <SectionSubHeader
                icon='tabler-map-2'
                title='Kontak & Domisili'
                description='Pilih wilayah secara berurutan: Provinsi → Kabupaten/Kota → Kecamatan → Kelurahan/Desa.'
              />
            </div>
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Divider />
          </Grid>

          {/* Nomor HP */}
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Nomor HP / WhatsApp'
              placeholder='8513 6373 842'
              value={formatPhone(values.phone)}
              onChange={event => handlePhoneChange(event.target.value)}
              error={Boolean(errors.phone)}
              helperText={
                errors.phone || 'Masukkan nomor tanpa 0 di depan. Contoh: 8513 6373 842.'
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
          </Grid>

          {/* Kode Pos */}
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Kode Pos'
              placeholder='70711'
              value={values.postalCode}
              onChange={event =>
                updateField('postalCode', event.target.value.replace(/\D/g, '').slice(0, 5))
              }
              helperText='5 digit kode pos domisili.'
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

          {/* 1. Provinsi */}
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label={
                <>
                  Provinsi <RequiredMark />
                </>
              }
              value={values.province}
              onChange={event => void handleProvinceChange(event.target.value)}
              disabled={loadingProvinces}
              error={Boolean(errors.province)}
              helperText={errors.province || 'Langkah 1: Pilih provinsi domisili.'}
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
                    <span>Memuat provinsi...</span>
                  </div>
                ) : (
                  <span className='text-textDisabled'>Pilih provinsi</span>
                )}
              </MenuItem>

              {provinces.map(province => (
                <MenuItem key={province.code} value={province.code}>
                  {province.name}
                </MenuItem>
              ))}
            </CustomTextField>
          </Grid>

          {/* 2. Kabupaten / Kota */}
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label={
                <>
                  Kabupaten / Kota <RequiredMark />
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
                  : 'Langkah 2: Pilih kabupaten atau kota.')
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
                {!values.province ? (
                  <span className='text-textDisabled'>Pilih provinsi terlebih dahulu</span>
                ) : loadingRegencies ? (
                  <div className='flex items-center gap-2'>
                    <CircularProgress size={16} />
                    <span>Memuat kabupaten/kota...</span>
                  </div>
                ) : (
                  <span className='text-textDisabled'>Pilih kabupaten/kota</span>
                )}
              </MenuItem>

              {regencies.map(regency => (
                <MenuItem key={regency.code} value={regency.code}>
                  {regency.name}
                </MenuItem>
              ))}
            </CustomTextField>
          </Grid>

          {/* 3. Kecamatan */}
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label={
                <>
                  Kecamatan <RequiredMark />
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
                  : 'Langkah 3: Pilih kecamatan.')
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
                {!values.regency ? (
                  <span className='text-textDisabled'>Pilih kabupaten/kota terlebih dahulu</span>
                ) : loadingDistricts ? (
                  <div className='flex items-center gap-2'>
                    <CircularProgress size={16} />
                    <span>Memuat kecamatan...</span>
                  </div>
                ) : (
                  <span className='text-textDisabled'>Pilih kecamatan</span>
                )}
              </MenuItem>

              {districts.map(district => (
                <MenuItem key={district.code} value={district.code}>
                  {district.name}
                </MenuItem>
              ))}
            </CustomTextField>
          </Grid>

          {/* 4. Kelurahan / Desa */}
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label={
                <>
                  Kelurahan / Desa <RequiredMark />
                </>
              }
              value={values.village}
              onChange={event => handleVillageChange(event.target.value)}
              disabled={!values.district || loadingVillages}
              error={Boolean(errors.village)}
              helperText={
                errors.village ||
                (!values.district
                  ? 'Pilih kecamatan terlebih dahulu.'
                  : 'Langkah 4: Pilih kelurahan atau desa.')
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
                {!values.district ? (
                  <span className='text-textDisabled'>Pilih kecamatan terlebih dahulu</span>
                ) : loadingVillages ? (
                  <div className='flex items-center gap-2'>
                    <CircularProgress size={16} />
                    <span>Memuat kelurahan/desa...</span>
                  </div>
                ) : (
                  <span className='text-textDisabled'>Pilih kelurahan/desa</span>
                )}
              </MenuItem>

              {villages.map(village => (
                <MenuItem key={village.code} value={village.code}>
                  {village.name}
                </MenuItem>
              ))}
            </CustomTextField>
          </Grid>

          {/* Ringkasan Wilayah Terpilih */}
          {(selectedProvince || selectedRegency || selectedDistrict || selectedVillage) && (
            <Grid size={{ xs: 12 }}>
              <div className='flex items-center gap-3 p-3 rounded-lg border border-primary/15 bg-primary/[0.04]'>
                <div className='flex items-center justify-center bs-10 is-10 rounded-lg bg-primary/10 text-primary shrink-0'>
                  <i className='tabler-map-2 text-lg' />
                </div>

                <div className='min-is-0 flex-1'>
                  <Typography variant='caption' color='text.secondary'>
                    Wilayah domisili terpilih
                  </Typography>

                  <Typography variant='body2' className='font-medium'>
                    {[
                      selectedVillage?.name || values.villageName,
                      selectedDistrict?.name || values.districtName,
                      selectedRegency?.name || values.regencyName,
                      selectedProvince?.name || values.provinceName
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </Typography>
                </div>

                <i
                  className={
                    values.village
                      ? 'tabler-circle-check text-success text-xl'
                      : 'tabler-clock text-warning text-xl'
                  }
                />
              </div>
            </Grid>
          )}

          {/* Alamat Lengkap */}
          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              multiline
              minRows={3}
              label='Alamat Lengkap'
              placeholder='Contoh: Jl. Ahmad Yani Km. 34, RT 004 / RW 002...'
              value={values.address}
              onChange={event => updateField('address', event.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start' sx={{ alignSelf: 'flex-start', mt: 1 }}>
                      <i className='tabler-map-pin' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  )
}

export default ParticipantPersonalCard
