'use client'

// MUI Imports
import Accordion from '@mui/material/Accordion'
import AccordionSummary from '@mui/material/AccordionSummary'
import AccordionDetails from '@mui/material/AccordionDetails'
import Typography from '@mui/material/Typography'
import Grid from '@mui/material/Grid2'
import Switch from '@mui/material/Switch'
import FormControlLabel from '@mui/material/FormControlLabel'
import Chip from '@mui/material/Chip'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'
import type { LandingPageFullData } from '@/views/front-pages/landing-page/defaultLandingData'

type SectionEditorsProps = {
  formData: LandingPageFullData
  onChange: (updater: (prev: LandingPageFullData) => LandingPageFullData) => void
}

const SectionEditors = ({ formData, onChange }: SectionEditorsProps) => {
  return (
    <div className='flex flex-col gap-3'>
      {/* 1. Hero */}
      <Accordion defaultExpanded>
        <AccordionSummary expandIcon={<i className='tabler-chevron-down' />}>
          <div className='flex items-center gap-3'>
            <Typography className='font-medium'>1. Hero Section</Typography>
            <Chip
              size='small'
              variant='tonal'
              color={formData.sections.hero ? 'success' : 'secondary'}
              label={formData.sections.hero ? 'Aktif' : 'Nonaktif'}
            />
          </div>
        </AccordionSummary>
        <AccordionDetails>
          <Grid container spacing={4}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Judul Baris 1'
                value={formData.hero.titleLine1}
                onChange={e =>
                  onChange(prev => ({ ...prev, hero: { ...prev.hero, titleLine1: e.target.value } }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Judul Highlight'
                value={formData.hero.titleHighlight}
                onChange={e =>
                  onChange(prev => ({ ...prev, hero: { ...prev.hero, titleHighlight: e.target.value } }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <CustomTextField
                fullWidth
                multiline
                rows={3}
                label='Deskripsi'
                value={formData.hero.description}
                onChange={e =>
                  onChange(prev => ({ ...prev, hero: { ...prev.hero, description: e.target.value } }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <CustomTextField
                fullWidth
                label='Label Tombol CTA'
                value={formData.hero.ctaLabel}
                onChange={e =>
                  onChange(prev => ({ ...prev, hero: { ...prev.hero, ctaLabel: e.target.value } }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <CustomTextField
                fullWidth
                label='Link CTA'
                value={formData.hero.ctaHref}
                onChange={e =>
                  onChange(prev => ({ ...prev, hero: { ...prev.hero, ctaHref: e.target.value } }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <CustomTextField
                fullWidth
                label='Teks Helper'
                value={formData.hero.helperText}
                onChange={e =>
                  onChange(prev => ({ ...prev, hero: { ...prev.hero, helperText: e.target.value } }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Gambar Dashboard (Light)'
                value={formData.hero.dashboardImageLight}
                onChange={e =>
                  onChange(prev => ({
                    ...prev,
                    hero: { ...prev.hero, dashboardImageLight: e.target.value }
                  }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Gambar Dashboard (Dark)'
                value={formData.hero.dashboardImageDark}
                onChange={e =>
                  onChange(prev => ({
                    ...prev,
                    hero: { ...prev.hero, dashboardImageDark: e.target.value }
                  }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.hero.enableParallax}
                    onChange={e =>
                      onChange(prev => ({
                        ...prev,
                        hero: { ...prev.hero, enableParallax: e.target.checked }
                      }))
                    }
                  />
                }
                label='Aktifkan efek parallax pada hero'
              />
            </Grid>
          </Grid>
        </AccordionDetails>
      </Accordion>

      {/* 2. Trust */}
      <Accordion>
        <AccordionSummary expandIcon={<i className='tabler-chevron-down' />}>
          <div className='flex items-center gap-3'>
            <Typography className='font-medium'>2. Keunggulan / Trust Section</Typography>
            <Chip
              size='small'
              variant='tonal'
              color={formData.sections.trust ? 'success' : 'secondary'}
              label={formData.sections.trust ? 'Aktif' : 'Nonaktif'}
            />
          </div>
        </AccordionSummary>
        <AccordionDetails>
          <Grid container spacing={4}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Heading'
                value={formData.trust.heading}
                onChange={e =>
                  onChange(prev => ({ ...prev, trust: { ...prev.trust, heading: e.target.value } }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Subheading'
                value={formData.trust.subheading}
                onChange={e =>
                  onChange(prev => ({ ...prev, trust: { ...prev.trust, subheading: e.target.value } }))
                }
              />
            </Grid>
            {formData.trust.items.map((item, idx) => (
              <Grid key={idx} size={{ xs: 12, md: 6 }}>
                <div className='p-4 rounded border flex flex-col gap-3'>
                  <Typography variant='body2' className='font-medium'>
                    Poin #{idx + 1}
                  </Typography>
                  <CustomTextField
                    fullWidth
                    label='Judul'
                    value={item.title}
                    onChange={e =>
                      onChange(prev => {
                        const items = [...prev.trust.items]
                        items[idx] = { ...items[idx], title: e.target.value }
                        return { ...prev, trust: { ...prev.trust, items } }
                      })
                    }
                  />
                  <CustomTextField
                    fullWidth
                    label='Deskripsi'
                    value={item.description}
                    onChange={e =>
                      onChange(prev => {
                        const items = [...prev.trust.items]
                        items[idx] = { ...items[idx], description: e.target.value }
                        return { ...prev, trust: { ...prev.trust, items } }
                      })
                    }
                  />
                </div>
              </Grid>
            ))}
          </Grid>
        </AccordionDetails>
      </Accordion>

      {/* 3. Featured & Promotion */}
      <Accordion>
        <AccordionSummary expandIcon={<i className='tabler-chevron-down' />}>
          <div className='flex items-center gap-3'>
            <Typography className='font-medium'>3. Pelatihan Pilihan & Promosi</Typography>
            <Chip
              size='small'
              variant='tonal'
              color={formData.sections.featuredTraining || formData.sections.promotion ? 'success' : 'secondary'}
              label={formData.sections.featuredTraining || formData.sections.promotion ? 'Aktif' : 'Nonaktif'}
            />
          </div>
        </AccordionSummary>
        <AccordionDetails>
          <Grid container spacing={4}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <CustomTextField
                fullWidth
                label='Badge Pelatihan Pilihan'
                value={formData.featuredTraining.badge}
                onChange={e =>
                  onChange(prev => ({
                    ...prev,
                    featuredTraining: { ...prev.featuredTraining, badge: e.target.value }
                  }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <CustomTextField
                fullWidth
                label='Heading Highlight'
                value={formData.featuredTraining.headingHighlight}
                onChange={e =>
                  onChange(prev => ({
                    ...prev,
                    featuredTraining: { ...prev.featuredTraining, headingHighlight: e.target.value }
                  }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <CustomTextField
                fullWidth
                label='Heading Suffix'
                value={formData.featuredTraining.headingSuffix}
                onChange={e =>
                  onChange(prev => ({
                    ...prev,
                    featuredTraining: { ...prev.featuredTraining, headingSuffix: e.target.value }
                  }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <CustomTextField
                fullWidth
                multiline
                rows={2}
                label='Subheading Pelatihan Pilihan'
                value={formData.featuredTraining.subheading}
                onChange={e =>
                  onChange(prev => ({
                    ...prev,
                    featuredTraining: { ...prev.featuredTraining, subheading: e.target.value }
                  }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Label Tombol Lihat Semua (Promosi)'
                value={formData.promotion.viewAllLabel}
                onChange={e =>
                  onChange(prev => ({
                    ...prev,
                    promotion: { ...prev.promotion, viewAllLabel: e.target.value }
                  }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.promotion.autoplay}
                    onChange={e =>
                      onChange(prev => ({
                        ...prev,
                        promotion: { ...prev.promotion, autoplay: e.target.checked }
                      }))
                    }
                  />
                }
                label='Autoplay carousel promosi pelatihan'
              />
            </Grid>
          </Grid>
        </AccordionDetails>
      </Accordion>

      {/* 4. How It Works & Stats */}
      <Accordion>
        <AccordionSummary expandIcon={<i className='tabler-chevron-down' />}>
          <div className='flex items-center gap-3'>
            <Typography className='font-medium'>4. Alur Kompetensi & Statistik</Typography>
            <Chip
              size='small'
              variant='tonal'
              color={formData.sections.howItWorks || formData.sections.platformStats ? 'success' : 'secondary'}
              label={formData.sections.howItWorks || formData.sections.platformStats ? 'Aktif' : 'Nonaktif'}
            />
          </div>
        </AccordionSummary>
        <AccordionDetails>
          <Grid container spacing={4}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <CustomTextField
                fullWidth
                label='Badge Alur'
                value={formData.howItWorks.badge}
                onChange={e =>
                  onChange(prev => ({
                    ...prev,
                    howItWorks: { ...prev.howItWorks, badge: e.target.value }
                  }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <CustomTextField
                fullWidth
                label='Heading Highlight'
                value={formData.howItWorks.headingHighlight}
                onChange={e =>
                  onChange(prev => ({
                    ...prev,
                    howItWorks: { ...prev.howItWorks, headingHighlight: e.target.value }
                  }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <CustomTextField
                fullWidth
                label='Heading Suffix'
                value={formData.howItWorks.headingSuffix}
                onChange={e =>
                  onChange(prev => ({
                    ...prev,
                    howItWorks: { ...prev.howItWorks, headingSuffix: e.target.value }
                  }))
                }
              />
            </Grid>
            {formData.platformStats.items.map((stat, idx) => (
              <Grid key={idx} size={{ xs: 12, sm: 6, md: 3 }}>
                <div className='p-3.5 rounded border flex flex-col gap-3'>
                  <CustomTextField
                    fullWidth
                    label='Judul Statistik'
                    value={stat.title}
                    onChange={e =>
                      onChange(prev => {
                        const items = [...prev.platformStats.items]
                        items[idx] = { ...items[idx], title: e.target.value }
                        return { ...prev, platformStats: { ...prev.platformStats, items } }
                      })
                    }
                  />
                  <CustomTextField
                    fullWidth
                    label='Nilai'
                    value={stat.value}
                    onChange={e =>
                      onChange(prev => {
                        const items = [...prev.platformStats.items]
                        items[idx] = { ...items[idx], value: e.target.value }
                        return { ...prev, platformStats: { ...prev.platformStats, items } }
                      })
                    }
                  />
                </div>
              </Grid>
            ))}
          </Grid>
        </AccordionDetails>
      </Accordion>

      {/* 5. FAQs */}
      <Accordion>
        <AccordionSummary expandIcon={<i className='tabler-chevron-down' />}>
          <div className='flex items-center gap-3'>
            <Typography className='font-medium'>5. Pertanyaan Umum (FAQ)</Typography>
            <Chip
              size='small'
              variant='tonal'
              color={formData.sections.faqs ? 'success' : 'secondary'}
              label={formData.sections.faqs ? 'Aktif' : 'Nonaktif'}
            />
          </div>
        </AccordionSummary>
        <AccordionDetails>
          <div className='flex flex-col gap-4'>
            <Grid container spacing={4}>
              <Grid size={{ xs: 12, sm: 4 }}>
                <CustomTextField
                  fullWidth
                  label='Badge FAQ'
                  value={formData.faqs.badge}
                  onChange={e =>
                    onChange(prev => ({ ...prev, faqs: { ...prev.faqs, badge: e.target.value } }))
                  }
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <CustomTextField
                  fullWidth
                  label='Heading Prefix'
                  value={formData.faqs.headingPrefix}
                  onChange={e =>
                    onChange(prev => ({
                      ...prev,
                      faqs: { ...prev.faqs, headingPrefix: e.target.value }
                    }))
                  }
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <CustomTextField
                  fullWidth
                  label='Heading Highlight'
                  value={formData.faqs.headingHighlight}
                  onChange={e =>
                    onChange(prev => ({
                      ...prev,
                      faqs: { ...prev.faqs, headingHighlight: e.target.value }
                    }))
                  }
                />
              </Grid>
            </Grid>

            {formData.faqs.items.map((faq, idx) => (
              <div key={faq.id || idx} className='p-4 rounded border flex flex-col gap-3'>
                <div className='flex items-center justify-between'>
                  <Typography variant='body2' className='font-medium'>
                    FAQ #{idx + 1}
                  </Typography>
                  <IconButton
                    size='small'
                    color='error'
                    onClick={() =>
                      onChange(prev => ({
                        ...prev,
                        faqs: {
                          ...prev.faqs,
                          items: prev.faqs.items.filter((_, i) => i !== idx)
                        }
                      }))
                    }
                  >
                    <i className='tabler-trash' />
                  </IconButton>
                </div>
                <CustomTextField
                  fullWidth
                  label='Pertanyaan'
                  value={faq.question}
                  onChange={e =>
                    onChange(prev => {
                      const items = [...prev.faqs.items]
                      items[idx] = { ...items[idx], question: e.target.value }
                      return { ...prev, faqs: { ...prev.faqs, items } }
                    })
                  }
                />
                <CustomTextField
                  fullWidth
                  multiline
                  rows={2}
                  label='Jawaban'
                  value={faq.answer}
                  onChange={e =>
                    onChange(prev => {
                      const items = [...prev.faqs.items]
                      items[idx] = { ...items[idx], answer: e.target.value }
                      return { ...prev, faqs: { ...prev.faqs, items } }
                    })
                  }
                />
              </div>
            ))}

            <div>
              <Button
                variant='tonal'
                startIcon={<i className='tabler-plus' />}
                onClick={() =>
                  onChange(prev => ({
                    ...prev,
                    faqs: {
                      ...prev.faqs,
                      items: [
                        ...prev.faqs.items,
                        {
                          id: `panel-${Date.now()}`,
                          question: '',
                          answer: ''
                        }
                      ]
                    }
                  }))
                }
              >
                Tambah Pertanyaan FAQ
              </Button>
            </div>
          </div>
        </AccordionDetails>
      </Accordion>

      {/* 6. Contact Us */}
      <Accordion>
        <AccordionSummary expandIcon={<i className='tabler-chevron-down' />}>
          <div className='flex items-center gap-3'>
            <Typography className='font-medium'>6. Informasi Kontak (Contact Us)</Typography>
            <Chip
              size='small'
              variant='tonal'
              color={formData.sections.contactUs ? 'success' : 'secondary'}
              label={formData.sections.contactUs ? 'Aktif' : 'Nonaktif'}
            />
          </div>
        </AccordionSummary>
        <AccordionDetails>
          <Grid container spacing={4}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Badge Kontak'
                value={formData.contactUs.badge}
                onChange={e =>
                  onChange(prev => ({
                    ...prev,
                    contactUs: { ...prev.contactUs, badge: e.target.value }
                  }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Label Tombol Kirim'
                value={formData.contactUs.submitLabel}
                onChange={e =>
                  onChange(prev => ({
                    ...prev,
                    contactUs: { ...prev.contactUs, submitLabel: e.target.value }
                  }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Email Resmi'
                value={formData.contactUs.email}
                onChange={e =>
                  onChange(prev => ({
                    ...prev,
                    contactUs: { ...prev.contactUs, email: e.target.value }
                  }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Nomor Telepon'
                value={formData.contactUs.phone}
                onChange={e =>
                  onChange(prev => ({
                    ...prev,
                    contactUs: { ...prev.contactUs, phone: e.target.value }
                  }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Judul Kartu Form'
                value={formData.contactUs.cardTitle}
                onChange={e =>
                  onChange(prev => ({
                    ...prev,
                    contactUs: { ...prev.contactUs, cardTitle: e.target.value }
                  }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Gambar Layanan'
                value={formData.contactUs.serviceImage}
                onChange={e =>
                  onChange(prev => ({
                    ...prev,
                    contactUs: { ...prev.contactUs, serviceImage: e.target.value }
                  }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <CustomTextField
                fullWidth
                multiline
                rows={2}
                label='Subjudul Kartu Form'
                value={formData.contactUs.cardSubtitle}
                onChange={e =>
                  onChange(prev => ({
                    ...prev,
                    contactUs: { ...prev.contactUs, cardSubtitle: e.target.value }
                  }))
                }
              />
            </Grid>
          </Grid>
        </AccordionDetails>
      </Accordion>
    </div>
  )
}

export default SectionEditors
