'use client'

import { useRef } from 'react'

import Grid from '@mui/material/Grid2'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import MenuItem from '@mui/material/MenuItem'
import InputAdornment from '@mui/material/InputAdornment'
import IconButton from '@mui/material/IconButton'
import Alert from '@mui/material/Alert'
import Divider from '@mui/material/Divider'
import CircularProgress from '@mui/material/CircularProgress'
import Tooltip from '@mui/material/Tooltip'
import Skeleton from '@mui/material/Skeleton'

import CustomTextField from '@core/components/mui/TextField'
import AppReactDatepicker from '@/libs/styles/AppReactDatepicker'
import ProfileImageCropDialog from './ProfileImageCropDialog'
import ProfilePhotoCard from './ProfilePhotoCard'
import { useProfileForm } from '@/hooks/profile/useProfileForm'
import { useProfileRegions } from '@/hooks/profile/useProfileRegions'

import { formatPhoneNumber, maskNik } from '@/utils/profile'
import { EDUCATION_OPTIONS } from '@/types/profile'
import styles from './Profile.module.css'

const Profile = () => {
  const regionsBridgeRef = useRef<(() => void) | undefined>(undefined)

  const {
    formData,
    setFormData,
    errors,
    setErrors,
    formError,
    setFormError,
    saveSuccess,
    isLoadingProfile,
    isSaving,
    isDirty,
    imgSrc,
    originalImgSrc,
    cropOpen,
    selectedImage,
    showNik,
    setShowNik,
    clearFeedback,
    handleFieldChange,
    handlePhoneChange,
    openCropDialog,
    closeCropDialog,
    handleCropComplete,
    handleResetPhoto,
    handleReset,
    handleSubmit
  } = useProfileForm(() => regionsBridgeRef.current?.())

  const {
    provinces,
    regencies,
    districts,
    villages,
    loadingProvinces,
    loadingRegencies,
    loadingDistricts,
    loadingVillages,
    selectedProvince,
    selectedRegency,
    selectedDistrict,
    selectedVillage,
    handleProvinceChange,
    handleRegencyChange,
    handleDistrictChange,
    handleVillageChange,
    resetSubRegions
  } = useProfileRegions({
    formData,
    setFormData,
    setErrors,
    clearFeedback
  })

  regionsBridgeRef.current = resetSubRegions

  if (isLoadingProfile) {
    return (
      <Card className={styles.profileCard}>
        <CardContent>
          <Skeleton variant='circular' width={96} height={96} />
          <Skeleton variant='text' width='40%' height={36} sx={{ mt: 3 }} />
          <Grid container spacing={5} sx={{ mt: 1 }}>
            {Array.from({ length: 6 }).map((_, idx) => (
              <Grid key={idx} size={{ xs: 12, sm: 6 }}>
                <Skeleton variant='rounded' height={42} />
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Card>
    )
  }

  const rawFormRecord = formData as unknown as Record<string, unknown>
  const nikValue =
    (typeof formData.nik === 'string' && formData.nik.trim()) ||
    (typeof rawFormRecord.nikMasked === 'string' && rawFormRecord.nikMasked.trim()) ||
    ''

  const nipValue =
    (typeof rawFormRecord.nip === 'string' ? rawFormRecord.nip : '')

  const nipError =
    (errors as Record<string, string | undefined>).nip || ''

  const displayedNik = !nikValue
    ? '-'
    : showNik
      ? nikValue
      : maskNik(nikValue)

  const displayedPhone = formatPhoneNumber(formData.phoneNumber)
  const hasSelectedRegion = Boolean(
    selectedProvince || selectedRegency || selectedDistrict || selectedVillage
  )

  return (
    <>
      <div className={styles.profileWrapper}>
        {formError && (
          <Alert
            severity='error'
            variant='outlined'
            className={styles.profileAlert}
            icon={<i className='tabler-alert-circle' />}
          >
            {formError}
          </Alert>
        )}

        {saveSuccess && (
          <Alert
            severity='success'
            variant='outlined'
            className={styles.profileAlert}
            icon={<i className='tabler-circle-check' />}
          >
            Perubahan profil berhasil disimpan.
          </Alert>
        )}

        <Card className={styles.profileCard}>
          <ProfilePhotoCard
            imgSrc={imgSrc}
            originalImgSrc={originalImgSrc}
            fullName={formData.fullName}
            disabled={isSaving}
            onSelectImageForCrop={openCropDialog}
            onResetPhoto={handleResetPhoto}
            onError={setFormError}
            onClearFeedback={clearFeedback}
          />

          <Divider />

          <CardContent>
            <form onSubmit={handleSubmit} noValidate>
              <Grid container spacing={5}>
                {/* INFORMASI AKUN */}
                <Grid size={{ xs: 12 }}>
                  <div className={styles.sectionHeader}>
                    <div className={styles.sectionIcon}>
                      <i className='tabler-user' />
                    </div>
                    <div>
                      <Typography variant='h6' className={styles.sectionTitle}>
                        Informasi Akun
                      </Typography>
                      <Typography variant='body2' color='text.secondary'>
                        Informasi dasar yang digunakan untuk akun Anda.
                      </Typography>
                    </div>
                  </div>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    fullWidth
                    required
                    label='Nama Lengkap'
                    value={formData.fullName}
                    placeholder='Nama lengkap'
                    error={Boolean(errors.fullName)}
                    helperText={errors.fullName || 'Gunakan nama sesuai identitas resmi.'}
                    onChange={event => handleFieldChange('fullName', event.target.value)}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    fullWidth
                    label='Username'
                    value={formData.username}
                    slotProps={{
                      input: {
                        readOnly: true,
                        startAdornment: (
                          <InputAdornment position='start'>
                            <span className={styles.usernamePrefix}>@</span>
                          </InputAdornment>
                        ),
                        endAdornment: (
                          <InputAdornment position='end'>
                            <Tooltip title='Username tidak dapat diubah'>
                              <span>
                                <i className='tabler-lock text-textSecondary' />
                              </span>
                            </Tooltip>
                          </InputAdornment>
                        )
                      }
                    }}
                    helperText={
                      <span className={styles.readonlyHelper}>
                        Username digunakan sebagai identitas login dan tidak dapat diubah.
                      </span>
                    }
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    fullWidth
                    required
                    type='email'
                    label='Email'
                    value={formData.email}
                    placeholder='nama@email.com'
                    error={Boolean(errors.email)}
                    helperText={errors.email || 'Gunakan email yang masih aktif.'}
                    onChange={event => handleFieldChange('email', event.target.value)}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    fullWidth
                    required
                    label='Nomor HP'
                    value={displayedPhone}
                    placeholder='8513 6373 842'
                    error={Boolean(errors.phoneNumber)}
                    helperText={errors.phoneNumber || 'Nomor akan disimpan tanpa +62.'}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position='start'>
                            <span className={styles.phonePrefix}>+62</span>
                          </InputAdornment>
                        )
                      },
                      htmlInput: { inputMode: 'numeric' }
                    }}
                    onChange={handlePhoneChange}
                  />
                </Grid>

                {/* DATA PRIBADI */}
                <Grid size={{ xs: 12 }}>
                  <Divider className={styles.sectionDivider} />
                  <div className={styles.sectionHeader}>
                    <div className={styles.sectionIcon}>
                      <i className='tabler-id' />
                    </div>
                    <div>
                      <Typography variant='h6' className={styles.sectionTitle}>
                        Data Pribadi
                      </Typography>
                      <Typography variant='body2' color='text.secondary'>
                        Data identitas pribadi peserta.
                      </Typography>
                    </div>
                  </div>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    fullWidth
                    label='NIK'
                    value={displayedNik}
                    slotProps={{
                      input: {
                        readOnly: true,
                        endAdornment: nikValue ? (
                          <InputAdornment position='end'>
                            <IconButton
                              edge='end'
                              onClick={() => setShowNik(prev => !prev)}
                              onMouseDown={event => event.preventDefault()}
                              aria-label={showNik ? 'Sembunyikan NIK' : 'Tampilkan NIK'}
                            >
                              <i className={showNik ? 'tabler-eye-off' : 'tabler-eye'} />
                            </IconButton>
                          </InputAdornment>
                        ) : undefined
                      },
                      htmlInput: { inputMode: 'numeric' }
                    }}
                    helperText={
                      <span className={styles.privateHelper}>
                        <i className='tabler-lock' />
                        NIK bersifat privat dan tidak dapat diubah dari halaman ini.
                      </span>
                    }
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    fullWidth
                    label='NIP'
                    value={nipValue}
                    placeholder='Masukkan NIP (opsional)'
                    error={Boolean(nipError)}
                    helperText={nipError || 'Nomor Induk Pegawai sesuai data kepegawaian.'}
                    slotProps={{
                      htmlInput: { inputMode: 'numeric', maxLength: 30 }
                    }}
                    onChange={event => {
                      const cleanedNip = event.target.value.replace(/[^\d\s-]/g, '')

                      handleFieldChange(
                        'nip' as keyof typeof formData,
                        cleanedNip as (typeof formData)[keyof typeof formData]
                      )
                    }}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    fullWidth
                    required
                    label='Tempat Lahir'
                    value={formData.birthPlace}
                    placeholder='Contoh: Banjarmasin'
                    error={Boolean(errors.birthPlace)}
                    helperText={errors.birthPlace}
                    onChange={event => handleFieldChange('birthPlace', event.target.value)}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <AppReactDatepicker
                    selected={formData.birthDate}
                    onChange={(date: Date | null) => handleFieldChange('birthDate', date)}
                    dateFormat='dd/MM/yyyy'
                    placeholderText='DD/MM/YYYY'
                    maxDate={new Date(new Date().setFullYear(new Date().getFullYear() - 17))}
                    showMonthDropdown
                    showYearDropdown
                    dropdownMode='select'
                    customInput={
                      <CustomTextField
                        fullWidth
                        required
                        label='Tanggal Lahir'
                        error={Boolean(errors.birthDate)}
                        helperText={errors.birthDate}
                      />
                    }
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    select
                    fullWidth
                    required
                    label='Jenis Kelamin'
                    value={formData.gender}
                    error={Boolean(errors.gender)}
                    helperText={errors.gender}
                    onChange={event => handleFieldChange('gender', event.target.value)}
                  >
                    <MenuItem value=''>Pilih jenis kelamin</MenuItem>
                    <MenuItem value='male'>Laki-laki</MenuItem>
                    <MenuItem value='female'>Perempuan</MenuItem>
                  </CustomTextField>
                </Grid>

                {/* ALAMAT DOMISILI */}
                <Grid size={{ xs: 12 }}>
                  <Divider className={styles.sectionDivider} />
                  <div className={styles.sectionHeader}>
                    <div className={styles.sectionIcon}>
                      <i className='tabler-map-pin' />
                    </div>
                    <div>
                      <Typography variant='h6' className={styles.sectionTitle}>
                        Alamat Domisili
                      </Typography>
                      <Typography variant='body2' color='text.secondary'>
                        Informasi wilayah dan alamat tempat tinggal Anda.
                      </Typography>
                    </div>
                  </div>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    select
                    fullWidth
                    required
                    label='Provinsi'
                    value={formData.provinceCode}
                    error={Boolean(errors.provinceCode)}
                    helperText={errors.provinceCode}
                    disabled={loadingProvinces}
                    onChange={event => handleProvinceChange(event.target.value)}
                    slotProps={{ select: { displayEmpty: true } }}
                  >
                    <MenuItem value=''>
                      {loadingProvinces ? 'Memuat provinsi...' : 'Pilih provinsi'}
                    </MenuItem>
                    {provinces.map(province => (
                      <MenuItem key={province.code} value={province.code}>
                        {province.name}
                      </MenuItem>
                    ))}
                  </CustomTextField>
                  {!errors.provinceCode && selectedProvince && (
                    <div className={styles.profileFieldHint}>
                      <i className='tabler-circle-check' />
                      {selectedProvince.name}
                    </div>
                  )}
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    select
                    fullWidth
                    required
                    label='Kabupaten / Kota'
                    value={formData.regencyCode}
                    error={Boolean(errors.regencyCode)}
                    helperText={errors.regencyCode}
                    disabled={!formData.provinceCode || loadingRegencies}
                    onChange={event => handleRegencyChange(event.target.value)}
                    slotProps={{ select: { displayEmpty: true } }}
                  >
                    <MenuItem value=''>
                      {!formData.provinceCode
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
                  {!errors.regencyCode && selectedRegency && (
                    <div className={styles.profileFieldHint}>
                      <i className='tabler-circle-check' />
                      {selectedRegency.name}
                    </div>
                  )}
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    select
                    fullWidth
                    required
                    label='Kecamatan'
                    value={formData.districtCode}
                    error={Boolean(errors.districtCode)}
                    helperText={errors.districtCode}
                    disabled={!formData.regencyCode || loadingDistricts}
                    onChange={event => handleDistrictChange(event.target.value)}
                    slotProps={{ select: { displayEmpty: true } }}
                  >
                    <MenuItem value=''>
                      {!formData.regencyCode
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
                  {!errors.districtCode && selectedDistrict && (
                    <div className={styles.profileFieldHint}>
                      <i className='tabler-circle-check' />
                      {selectedDistrict.name}
                    </div>
                  )}
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    select
                    fullWidth
                    required
                    label='Kelurahan / Desa'
                    value={formData.villageCode}
                    error={Boolean(errors.villageCode)}
                    helperText={errors.villageCode}
                    disabled={!formData.districtCode || loadingVillages}
                    onChange={event => handleVillageChange(event.target.value)}
                    slotProps={{ select: { displayEmpty: true } }}
                  >
                    <MenuItem value=''>
                      {!formData.districtCode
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
                  {!errors.villageCode && selectedVillage && (
                    <div className={styles.profileFieldHint}>
                      <i className='tabler-circle-check' />
                      {selectedVillage.name}
                    </div>
                  )}
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <CustomTextField
                    fullWidth
                    required
                    multiline
                    minRows={3}
                    label='Alamat Lengkap'
                    value={formData.address}
                    placeholder='Contoh: Jl. Ahmad Yani No. 10, RT 01/RW 02'
                    error={Boolean(errors.address)}
                    helperText={
                      errors.address ||
                      'Masukkan nama jalan, nomor rumah, RT/RW, dan detail alamat lainnya.'
                    }
                    onChange={event => handleFieldChange('address', event.target.value)}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    fullWidth
                    required
                    label='Kode Pos'
                    value={formData.postalCode}
                    placeholder='Contoh: 70111'
                    error={Boolean(errors.postalCode)}
                    helperText={errors.postalCode || 'Kode pos sesuai wilayah tempat tinggal.'}
                    slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 5 } }}
                    onChange={event => {
                      const postalCode = event.target.value.replace(/\D/g, '').slice(0, 5)

                      handleFieldChange('postalCode', postalCode)
                    }}
                  />
                </Grid>

                {hasSelectedRegion && (
                  <Grid size={{ xs: 12 }}>
                    <div className={styles.profileRegionSummary}>
                      <div className={styles.profileRegionSummaryIcon}>
                        <i className='tabler-map-2' />
                      </div>
                      <div className={styles.profileRegionSummaryContent}>
                        <Typography variant='caption' color='text.secondary'>
                          Wilayah yang dipilih
                        </Typography>
                        <Typography variant='body2' className={styles.profileRegionSummaryText}>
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
                      <div className={styles.profileRegionSummaryStatus}>
                        <i className='tabler-circle-check' />
                      </div>
                    </div>
                  </Grid>
                )}

                {/* PENDIDIKAN */}
                <Grid size={{ xs: 12 }}>
                  <Divider className={styles.sectionDivider} />
                  <div className={styles.sectionHeader}>
                    <div className={styles.sectionIcon}>
                      <i className='tabler-school' />
                    </div>
                    <div>
                      <Typography variant='h6' className={styles.sectionTitle}>
                        Pendidikan
                      </Typography>
                      <Typography variant='body2' color='text.secondary'>
                        Informasi pendidikan terakhir Anda.
                      </Typography>
                    </div>
                  </div>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    select
                    fullWidth
                    label='Pendidikan Terakhir'
                    value={formData.education}
                    onChange={event => handleFieldChange('education', event.target.value)}
                  >
                    <MenuItem value=''>Pilih pendidikan terakhir</MenuItem>
                    {EDUCATION_OPTIONS.map(option => (
                      <MenuItem key={option.value} value={option.value}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </CustomTextField>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    fullWidth
                    label='Institusi Pendidikan'
                    value={formData.institution}
                    placeholder='Nama sekolah / universitas'
                    onChange={event => handleFieldChange('institution', event.target.value)}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    fullWidth
                    label='Tahun Lulus'
                    value={formData.graduationYear}
                    placeholder='Contoh: 2027'
                    error={Boolean(errors.graduationYear)}
                    helperText={errors.graduationYear || 'Masukkan tahun kelulusan, contoh 2027.'}
                    slotProps={{
                      htmlInput: { inputMode: 'numeric', pattern: '[0-9]*', maxLength: 4 }
                    }}
                    onChange={event => {
                      const value = event.target.value.replace(/\D/g, '').slice(0, 4)

                      handleFieldChange('graduationYear', value)
                    }}
                  />
                </Grid>

                {/* ACTIONS */}
                <Grid size={{ xs: 12 }}>
                  <Divider className={styles.sectionDivider} />
                  <div className={styles.formActions}>
                    <div>
                      {isDirty && (
                        <Typography variant='caption' color='text.secondary'>
                          Ada perubahan yang belum disimpan.
                        </Typography>
                      )}
                    </div>

                    <div className={styles.actionButtons}>
                      <Button
                        type='button'
                        variant='tonal'
                        color='secondary'
                        disabled={!isDirty || isSaving}
                        onClick={handleReset}
                      >
                        Reset
                      </Button>

                      <Button
                        type='submit'
                        variant='contained'
                        disabled={!isDirty || isSaving}
                        startIcon={
                          isSaving ? (
                            <CircularProgress size={16} color='inherit' />
                          ) : (
                            <i className='tabler-device-floppy' />
                          )
                        }
                      >
                        {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
                      </Button>
                    </div>
                  </div>
                </Grid>
              </Grid>
            </form>
          </CardContent>
        </Card>
      </div>

      <ProfileImageCropDialog
        open={cropOpen}
        image={selectedImage}
        onClose={closeCropDialog}
        onComplete={handleCropComplete}
      />
    </>
  )
}

export default Profile
