'use client'

// React Imports
import { useEffect, useRef, useState, type FormEvent } from 'react'

// MUI Imports
import Typography from '@mui/material/Typography'
import Grid from '@mui/material/Grid2'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'

// Third-party Imports
import classnames from 'classnames'

// Motion Imports
import { MotionReveal } from './MotionPrimitives'

// Components Imports
import CustomAvatar from '@core/components/mui/Avatar'
import CustomTextField from '@core/components/mui/TextField'

// Hook Imports
import { useIntersection } from '@/hooks/useIntersection'
import { useLandingPageCms } from '@/hooks/useLandingPageCms'
import { useContactInquiries } from '@/hooks/cms/useContactInquiries'

// Styles Imports
import frontCommonStyles from '@views/front-pages/styles.module.css'
import styles from './styles.module.css'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type FieldErrors = {
  fullName?: string
  email?: string
  message?: string
}

const ContactUs = () => {
  // Refs
  const skipIntersection = useRef(true)
  const ref = useRef<null | HTMLDivElement>(null)

  // Hooks
  const { updateIntersections } = useIntersection()
  const { data } = useLandingPageCms()
  const { submitInquiry, submitting } = useContactInquiries({ autoFetch: false })
  const contact = data.contactUs

  // Form states
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (skipIntersection.current) {
          skipIntersection.current = false

          return
        }

        updateIntersections({ [entry.target.id]: entry.isIntersecting })
      },
      { threshold: 0.35 }
    )

    ref.current && observer.observe(ref.current)

    return () => observer.disconnect()

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const validateForm = (nameVal: string, emailVal: string, messageVal: string): FieldErrors => {
    const nextErrors: FieldErrors = {}

    if (nameVal.length < 2) {
      nextErrors.fullName = 'Nama lengkap minimal 2 karakter.'
    }

    if (!EMAIL_REGEX.test(emailVal)) {
      nextErrors.email = 'Format alamat email belum valid.'
    }

    if (messageVal.length < 5) {
      nextErrors.message = 'Pesan atau kebutuhan minimal 5 karakter.'
    }

    return nextErrors
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const trimmedName = fullName.trim()
    const trimmedEmail = email.trim()
    const trimmedMessage = message.trim()

    const nextErrors = validateForm(trimmedName, trimmedEmail, trimmedMessage)

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      setSubmitError(null)
      setSubmittedMessage(null)

      return
    }

    setFieldErrors({})
    setSubmitError(null)
    setSubmittedMessage(null)

    const result = await submitInquiry({
      fullName: trimmedName,
      email: trimmedEmail,
      message: trimmedMessage
    })

    if (!result.ok) {
      setSubmitError(result.message)

      return
    }

    setFullName('')
    setEmail('')
    setMessage('')
    setSubmittedMessage(
      result.message || 'Pesan Anda telah kami terima. Tim DISKOP akan menindaklanjutinya.'
    )
  }

  return (
    <section id='contact-us' className='plb-[100px] bg-backgroundDefault' ref={ref}>
      <div className={classnames('flex flex-col gap-14', frontCommonStyles.layoutSpacing)}>
        {/* Section Heading */}
        <MotionReveal className='flex flex-col gap-y-4 items-center justify-center'>
          <Chip size='small' variant='tonal' color='primary' label={contact.badge} />

          <div className='flex flex-col items-center gap-y-1 justify-center flex-wrap'>
            <div className='flex items-center gap-x-2'>
              <Typography color='text.primary' variant='h4'>
                <span className='relative z-[1] font-extrabold'>
                  {contact.headingHighlight}
                  <img
                    src='/images/front-pages/landing-page/bg-shape.png'
                    alt='bg-shape'
                    className='absolute block-end-0 z-[1] bs-[40%] is-[132%] -inline-start-[19%] block-start-[17px]'
                  />
                </span>{' '}
                {contact.headingSuffix}
              </Typography>
            </div>

            <Typography className='text-center'>{contact.subheading}</Typography>
          </div>
        </MotionReveal>

        <div className='lg:pis-[38px]'>
          <Grid container spacing={6}>
            {/* Contact Information */}
            <Grid size={{ xs: 12, md: 6, lg: 5 }}>
              <MotionReveal y={26} delay={0.08}>
                <div className={classnames('border p-[10px] relative transition-shadow hover:shadow-md', styles.contactRadius)}>
                <img
                  src='/images/front-pages/landing-page/contact-border.png'
                  className='absolute -block-start-[7%] -inline-start-[8%] max-is-full max-lg:hidden'
                  alt='contact-border'
                  width='180'
                />

                <img
                  src={contact.serviceImage || '/images/front-pages/landing-page/customer-service.png'}
                  alt='Layanan DISKOP'
                  className={classnames('is-full', styles.contactRadius)}
                />

                <div className='flex justify-between flex-wrap gap-4 pli-6 pbs-4 pbe-[10px]'>
                  <div className='flex gap-3'>
                    <CustomAvatar variant='rounded' size={36} skin='light' color='primary'>
                      <i className='tabler-mail' />
                    </CustomAvatar>

                    <div>
                      <Typography>Email</Typography>
                      <Typography color='text.primary' className='font-medium'>
                        {contact.email}
                      </Typography>
                    </div>
                  </div>

                  <div className='flex gap-3'>
                    <CustomAvatar variant='rounded' size={36} skin='light' color='success'>
                      <i className='tabler-phone' />
                    </CustomAvatar>

                    <div>
                      <Typography>Telepon</Typography>
                      <Typography color='text.primary' className='font-medium'>
                        {contact.phone}
                      </Typography>
                    </div>
                  </div>
                </div>
              </div>
              </MotionReveal>
            </Grid>

            {/* Contact Form */}
            <Grid size={{ xs: 12, md: 6, lg: 7 }}>
              <MotionReveal y={28} delay={0.16}>
                <Card className='transition-shadow hover:shadow-md'>
                <CardContent className='p-6 sm:p-8'>
                  <div className='flex flex-col gap-y-1.5 mbe-7'>
                    <Typography variant='h4'>{contact.cardTitle}</Typography>

                    <Typography color='text.secondary'>{contact.cardSubtitle}</Typography>
                  </div>

                  {submittedMessage ? (
                    <div className='rounded-lg border border-success/30 bg-success/5 p-6 flex flex-col gap-4'>
                      <div className='flex items-start gap-3.5'>
                        <CustomAvatar variant='rounded' skin='light' color='success' size={40}>
                          <i className='tabler-circle-check text-[22px]' />
                        </CustomAvatar>

                        <div className='flex flex-col gap-1'>
                          <Typography variant='h6' color='text.primary'>
                            Pesan Terkirim
                          </Typography>
                          <Typography variant='body2' color='text.secondary'>
                            {submittedMessage}
                          </Typography>
                        </div>
                      </div>

                      <div>
                        <Button
                          variant='tonal'
                          color='success'
                          size='small'
                          onClick={() => setSubmittedMessage(null)}
                        >
                          Kirim Pesan Lainnya
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} noValidate className='flex flex-col gap-6'>
                      <div className='flex flex-col sm:flex-row gap-5 is-full'>
                        <CustomTextField
                          fullWidth
                          label='Nama lengkap'
                          id='name-input'
                          value={fullName}
                          onChange={e => {
                            setFullName(e.target.value)
                            if (fieldErrors.fullName) {
                              setFieldErrors(prev => ({ ...prev, fullName: undefined }))
                            }
                          }}
                          error={Boolean(fieldErrors.fullName)}
                          helperText={fieldErrors.fullName}
                          required
                        />

                        <CustomTextField
                          fullWidth
                          label='Alamat email'
                          id='email-input'
                          type='email'
                          value={email}
                          onChange={e => {
                            setEmail(e.target.value)
                            if (fieldErrors.email) {
                              setFieldErrors(prev => ({ ...prev, email: undefined }))
                            }
                          }}
                          error={Boolean(fieldErrors.email)}
                          helperText={fieldErrors.email}
                          required
                        />
                      </div>

                      <CustomTextField
                        fullWidth
                        label='Pesan atau kebutuhan'
                        id='message-input'
                        multiline
                        rows={7}
                        placeholder='Ceritakan kebutuhan, pertanyaan, atau rencana kerja sama Anda...'
                        value={message}
                        onChange={e => {
                          setMessage(e.target.value)
                          if (fieldErrors.message) {
                            setFieldErrors(prev => ({ ...prev, message: undefined }))
                          }
                        }}
                        error={Boolean(fieldErrors.message)}
                        helperText={fieldErrors.message}
                        required
                      />

                      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1'>
                        <Button type='submit' variant='contained' disabled={submitting}>
                          {submitting ? 'Mengirim...' : contact.submitLabel}
                        </Button>

                        {submitError && (
                          <Typography variant='body2' color='error.main'>
                            {submitError}
                          </Typography>
                        )}
                      </div>
                    </form>
                  )}
                </CardContent>
                </Card>
              </MotionReveal>
            </Grid>
          </Grid>
        </div>
      </div>
    </section>
  )
}

export default ContactUs
