'use client'

// React Imports
import { useState, type ReactNode } from 'react'

// Next Imports
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'

// MUI Imports
import useMediaQuery from '@mui/material/useMediaQuery'
import { styled, useTheme } from '@mui/material/styles'
import Stepper from '@mui/material/Stepper'
import MuiStep from '@mui/material/Step'
import StepLabel from '@mui/material/StepLabel'
import Typography from '@mui/material/Typography'
import Alert from '@mui/material/Alert'
import type { StepProps } from '@mui/material/Step'

// Third-party Imports
import classnames from 'classnames'

// Type Imports
import type { SystemMode } from '@core/types'
import type { RegisterFormData } from '@/types/register'

// Component Imports
import CustomAvatar from '@core/components/mui/Avatar'
import DirectionalIcon from '@components/DirectionalIcon'
import Logo from '@components/layout/shared/Logo'
import StepperWrapper from '@core/styles/stepper'

// Step Components
import StepAccountDetails from './StepAccountDetails'
import StepPersonalInfo from './StepPersonalInfo'
import StepProfile from './StepProfile'
import StepPurpose from './StepPurpose'

// Hook Imports
import { useImageVariant } from '@core/hooks/useImageVariant'
import { useSettings } from '@core/hooks/useSettings'
import {
  useParticipantRegister,
  type RegisterFieldErrors
} from '@/hooks/useParticipantRegister'

// Style Imports
import styles from './styles.module.css'

// Styled Components
const MaskImg = styled('img')({
  blockSize: 'auto',
  maxBlockSize: 250,
  inlineSize: '100%',
  position: 'absolute',
  insetBlockEnd: 0,
  zIndex: 0,
  pointerEvents: 'none'
})

// Steps
const steps = [
  {
    title: 'Akun',
    icon: 'tabler-user-plus',
    subtitle: 'Buat akun DISKOP'
  },
  {
    title: 'Biodata',
    icon: 'tabler-id',
    subtitle: 'Data pribadi'
  },
  {
    title: 'Profil',
    icon: 'tabler-user',
    subtitle: 'Profil peserta'
  },
  {
    title: 'Tujuan',
    icon: 'tabler-target-arrow',
    subtitle: 'Minat & tujuan'
  }
]

const FIELD_STEP_MAP: Record<keyof RegisterFieldErrors, number> = {
  username: 0,
  email: 0,
  phone: 0,
  password: 0,
  confirmPassword: 0,
  nik: 1,
  fullName: 1,
  birthPlace: 1,
  birthDate: 1,
  gender: 1,
  provinceCode: 2,
  regencyCode: 2,
  districtCode: 2,
  villageCode: 2,
  fullAddress: 2,
  postalCode: 2,
  education: 2,
  institution: 2,
  major: 2,
  graduationYear: 2,
  employmentStatus: 2,
  companyName: 2,
  position: 2,
  businessName: 2,
  businessField: 2,
  interest: 3,
  purpose: 3,
  motivation: 3
}

// Styled Step
const Step = styled(MuiStep)<StepProps>(({ theme }) => ({
  paddingInline: theme.spacing(5),
  paddingBlock: theme.spacing(1),
  position: 'relative',

  '& + i': {
    color: 'var(--mui-palette-divider)',
    transition: 'color 400ms ease'
  },

  '&:first-of-type': {
    paddingInlineStart: 0
  },

  '&:last-of-type': {
    paddingInlineEnd: 0
  },

  '& .MuiStepLabel-iconContainer': {
    display: 'none'
  },

  '& .step-title': {
    transition: 'color 300ms ease, transform 300ms ease'
  },

  '& .step-subtitle': {
    transition: 'color 300ms ease'
  },

  '&.Mui-completed .step-title, &.Mui-completed .step-subtitle': {
    color: 'var(--mui-palette-text-disabled)'
  },

  '&.Mui-completed + i': {
    color: 'var(--mui-palette-primary-main)'
  },

  [theme.breakpoints.down('md')]: {
    padding: 0,

    ':not(:last-of-type)': {
      marginBlockEnd: theme.spacing(4)
    }
  }
}))

const RegisterMultiSteps = ({ mode }: { mode: SystemMode }) => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const rawCallbackUrl = searchParams.get('callbackUrl') ?? ''
  const callbackUrl =
    rawCallbackUrl.startsWith('/') && !rawCallbackUrl.startsWith('//') ? rawCallbackUrl : ''
  const loginHref = callbackUrl
    ? `/auth/login?callbackUrl=${encodeURIComponent(callbackUrl)}`
    : '/auth/login'

  // =========================================================
  // States
  // =========================================================

  const [activeStep, setActiveStep] = useState(0)
  const [direction, setDirection] = useState<'next' | 'prev'>('next')
  const [animationKey, setAnimationKey] = useState(0)

  const [formData, setFormData] = useState<RegisterFormData>({
    account: {
      username: '',
      email: '',
      phone: '',
      password: '',
      passwordConfirmation: ''
    },

    personal: {
      nik: '',
      fullName: '',
      birthPlace: '',
      birthDate: null,
      gender: ''
    },

    profile: {
      provinceCode: '',
      regencyCode: '',
      districtCode: '',
      villageCode: '',

      fullAddress: '',
      postalCode: '',

      education: '',
      institution: '',
      major: '',
      graduationYear: '',

      employmentStatus: '',
      companyName: '',
      position: '',
      businessName: '',
      businessField: ''
    },

    purpose: {
      interest: '',
      purpose: '',
      motivation: ''
    }
  })

  // =========================================================
  // Registration Hook & Field Errors
  // =========================================================

  const {
    usernameStatus,
    usernameMessage,
    checkUsername,
    resetUsernameCheck,
    submitRegistration,
    isSubmitting,
    submitError,
    submitSuccess,
    fieldErrors,
    clearSubmitFeedback
  } = useParticipantRegister()

  const [clearedFields, setClearedFields] = useState<
    Partial<Record<keyof RegisterFieldErrors, true>>
  >({})

  const mergedFieldErrors: RegisterFieldErrors = Object.fromEntries(
    Object.entries(fieldErrors ?? {}).filter(
      ([key]) => !clearedFields[key as keyof RegisterFieldErrors]
    )
  ) as RegisterFieldErrors

  const clearFieldError = (field: keyof RegisterFieldErrors) => {
    setClearedFields(prev => {
      if (prev[field]) return prev

      return {
        ...prev,
        [field]: true
      }
    })
  }

  // =========================================================
  // Update Form Handlers per Section
  // =========================================================

  const handleAccountChange = (data: Partial<RegisterFormData['account']>) => {
    setFormData(prev => ({
      ...prev,
      account: {
        ...prev.account,
        ...data
      }
    }))
  }

  const handlePersonalChange = (data: Partial<RegisterFormData['personal']>) => {
    setFormData(prev => ({
      ...prev,
      personal: {
        ...prev.personal,
        ...data
      }
    }))
  }

  const handleProfileChange = (data: Partial<RegisterFormData['profile']>) => {
    setFormData(prev => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...data
      }
    }))
  }

  const handlePurposeChange = (data: Partial<RegisterFormData['purpose']>) => {
    setFormData(prev => ({
      ...prev,
      purpose: {
        ...prev.purpose,
        ...data
      }
    }))
  }

  // =========================================================
  // Images
  // =========================================================

  const darkImg = '/images/pages/auth-reg-multi-mask-dark.png'
  const lightImg = '/images/pages/auth-reg-multi-mask-light.png'

  // =========================================================
  // Hooks
  // =========================================================

  const { settings } = useSettings()
  const theme = useTheme()
  const isSmallScreen = useMediaQuery(theme.breakpoints.down('md'))
  const authBackground = useImageVariant(mode, lightImg, darkImg)

  // =========================================================
  // Handle Stepper & Submit
  // =========================================================

  const goToStep = (targetStep: number) => {
    if (
      targetStep === activeStep ||
      targetStep < 0 ||
      targetStep >= steps.length
    ) {
      return
    }

    setDirection(targetStep < activeStep ? 'prev' : 'next')

    requestAnimationFrame(() => {
      setActiveStep(targetStep)
      setAnimationKey(prev => prev + 1)
    })
  }

  const handleNext = () => {
    if (activeStep >= steps.length - 1) {
      return
    }

    goToStep(activeStep + 1)
  }

  const handlePrev = () => {
    if (activeStep <= 0) {
      return
    }

    goToStep(activeStep - 1)
  }

  const handleSubmitRegistration = async () => {
    setClearedFields({})
    const result = await submitRegistration(formData)

    if (!result.ok) {
      const errorKeys = result.fieldErrors
        ? (Object.keys(result.fieldErrors) as (keyof RegisterFieldErrors)[])
        : []

      const firstErrorField = errorKeys[0]

      if (firstErrorField && firstErrorField in FIELD_STEP_MAP) {
        goToStep(FIELD_STEP_MAP[firstErrorField])
      }

      return
    }

    const target = callbackUrl
      ? `/auth/login?callbackUrl=${encodeURIComponent(callbackUrl)}`
      : result.redirectTo || '/auth/login'

    window.setTimeout(() => {
      router.push(target)
      router.refresh()
    }, 900)
  }

  // =========================================================
  // Progress
  // =========================================================

  const progress = ((activeStep + 1) / steps.length) * 100

  // =========================================================
  // Step Content Renderer
  // =========================================================

  const renderStepContent = () => {
    let stepComponent: ReactNode = null

    switch (activeStep) {
      case 0:
        stepComponent = (
          <StepAccountDetails
            value={formData.account}
            onChange={handleAccountChange}
            handleNext={handleNext}
            usernameStatus={usernameStatus}
            usernameMessage={usernameMessage}
            checkUsername={checkUsername}
            resetUsernameCheck={resetUsernameCheck}
            externalErrors={mergedFieldErrors}
            clearExternalError={clearFieldError}
          />
        )
        break

      case 1:
        stepComponent = (
          <StepPersonalInfo
            value={formData.personal}
            onChange={handlePersonalChange}
            handleNext={handleNext}
            handlePrev={handlePrev}
            externalErrors={mergedFieldErrors}
            clearExternalError={clearFieldError}
          />
        )
        break

      case 2:
        // @ts-ignore
        stepComponent = (
          <StepProfile
            value={formData.profile}
            onChange={handleProfileChange}
            handleNext={handleNext}
            handlePrev={handlePrev}
            externalErrors={mergedFieldErrors}
            clearExternalError={clearFieldError}
          />
        )
        break

      case 3:
        stepComponent = (
          <StepPurpose
            value={formData.purpose}
            onChange={handlePurposeChange}
            handlePrev={handlePrev}
            onSubmit={handleSubmitRegistration}
            isSubmitting={isSubmitting}
            externalErrors={mergedFieldErrors}
            clearExternalError={clearFieldError}
          />
        )
        break

      default:
        stepComponent = null
    }

    return (
      <div
        key={animationKey}
        className={classnames(
          styles.stepContent,
          direction === 'next' ? styles.stepNext : styles.stepPrev
        )}
      >
        {stepComponent}
      </div>
    )
  }

  // =========================================================
  // Render
  // =========================================================

  return (
    <div className={styles.page}>
      {/* Ambient Background */}
      <div className={styles.ambientGlow} />
      <div className={styles.ambientGlowSecondary} />

      {/* =====================================================
          LEFT CONTENT
          ===================================================== */}

      <div
        className={classnames(styles.illustrationPanel, {
          'border-ie': settings.skin === 'bordered'
        })}
      >
        <div className={styles.illustrationGrid} />

        <div className={styles.illustrationContent}>
          <div className={styles.eyebrow}>
            <span className={styles.eyebrowDot} />
            <span>PENDAFTARAN PESERTA DISKOP</span>
          </div>

          <Typography component='h1' className={styles.heroTitle}>
            Tingkatkan kompetensi.
            <br />
            <span>Bangun masa depan.</span>
          </Typography>

          <Typography className={styles.heroDescription}>
            Lengkapi data Anda untuk menjadi peserta DISKOP dan akses berbagai
            program pelatihan yang tersedia.
          </Typography>

          {/* Progress */}
          <div className={styles.progressWrapper}>
            <div className={styles.progressHeader}>
              <span>
                Langkah {activeStep + 1} dari {steps.length}
              </span>
              <span>{Math.round(progress)}%</span>
            </div>

            <div className={styles.progressTrack}>
              <div
                className={styles.progressBar}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Decorative Mask */}
        {!isSmallScreen && (
          <MaskImg
            alt=''
            src={authBackground}
            className={classnames(styles.mask, {
              'scale-x-[-1]': theme.direction === 'rtl'
            })}
          />
        )}
      </div>

      {/* =====================================================
          RIGHT CONTENT
          ===================================================== */}

      <div className={styles.formPanel}>
        <div className={styles.formGlow} />

        {/* Logo */}
        <Link
          href='/'
          aria-label='Kembali ke beranda DISKOP'
          className={styles.logo}
        >
          <Logo />
        </Link>

        <div className={styles.formContainer}>
          {/* Mobile Heading */}
          <div className={styles.mobileHeading}>
            <Typography component='div' className={styles.mobileEyebrow}>
              PENDAFTARAN PESERTA
            </Typography>

            <Typography component='h1' className={styles.mobileTitle}>
              Daftar sebagai Peserta DISKOP
            </Typography>
          </div>

          {/* Submit Feedback Alert */}
          {(submitError || submitSuccess) && (
            <div className='mb-5'>
              {submitError && (
                <Alert severity='error' onClose={clearSubmitFeedback}>
                  {submitError}
                </Alert>
              )}
              {submitSuccess && (
                <Alert severity='success'>{submitSuccess}</Alert>
              )}
            </div>
          )}

          {/* =================================================
              Stepper
              ================================================= */}

          <StepperWrapper className={styles.stepperWrapper}>
            <Stepper
              activeStep={activeStep}
              connector={
                !isSmallScreen ? (
                  <DirectionalIcon
                    ltrIconClass='tabler-chevron-right'
                    rtlIconClass='tabler-chevron-left'
                    className={styles.connector}
                  />
                ) : null
              }
              className={styles.stepper}
            >
              {steps.map((step, index) => {
                const isActive = activeStep === index
                const isCompleted = activeStep > index

                return (
                  <Step
                    key={step.title}
                    className={classnames({
                      [styles.activeStep]: isActive,
                      [styles.completedStep]: isCompleted
                    })}
                  >
                    <StepLabel>
                      <div className='step-label'>
                        <CustomAvatar
                          variant='rounded'
                          skin={isActive ? 'filled' : 'light'}
                          {...((isActive || isCompleted) && {
                            color: 'primary'
                          })}
                          {...(isActive && { className: 'shadow-primarySm' })}
                          size={38}
                        >
                          {isCompleted ? (
                            <i className='tabler-check text-[20px]' />
                          ) : (
                            <i className={classnames(step.icon, 'text-[21px]')} />
                          )}
                        </CustomAvatar>

                        <div>
                          <Typography className='step-title'>
                            {step.title}
                          </Typography>

                          <Typography
                            className='step-subtitle'
                            color='text.secondary'
                          >
                            {step.subtitle}
                          </Typography>
                        </div>
                      </div>
                    </StepLabel>
                  </Step>
                )
              })}
            </Stepper>

            {/* =================================================
                Step Content
                ================================================= */}

            {renderStepContent()}
          </StepperWrapper>
        </div>

        {/* =====================================================
            Footer
            ===================================================== */}

        <div className={styles.footer}>
          <Typography variant='body2' color='text.secondary'>
            Sudah memiliki akun?{' '}
            <Link href={loginHref} className={styles.loginLink}>
              Masuk
            </Link>
          </Typography>

          <Typography variant='caption' color='text.disabled'>
            © {new Date().getFullYear()} DISKOP · Pemerintah Kota Banjarbaru
          </Typography>
        </div>
      </div>
    </div>
  )
}

export default RegisterMultiSteps
