'use client'

import Typography from '@mui/material/Typography'

import type { SystemMode } from '@core/types'

import Link from '@components/Link'
import Logo from '@components/layout/shared/Logo'
import { useImageVariant } from '@core/hooks/useImageVariant'

import styles from './styles.module.css'

interface LoginBrandPanelProps {
  mode: SystemMode
}

const TRUST_ITEMS = [
  { icon: 'tabler-shield-check', title: 'Terpercaya', subtitle: 'Platform resmi' },
  { icon: 'tabler-certificate', title: 'Terukur', subtitle: 'Kompetensi & sertifikat' },
  { icon: 'tabler-building-community', title: 'Terhubung', subtitle: 'Dengan dunia kerja' }
]

export const LoginBrandPanel = ({ mode }: LoginBrandPanelProps) => {
  const illustration = useImageVariant(
    mode,
    '/images/illustrations/auth/login-diskop.png',
    '/images/illustrations/auth/v2-login-dark.png'
  )

  return (
    <section className={styles.visualPanel}>
      <div className={styles.visualGlowOne} />
      <div className={styles.visualGlowTwo} />
      <div className={styles.visualGrid} />

      <span className={`${styles.particle} ${styles.particleOne}`} />
      <span className={`${styles.particle} ${styles.particleTwo}`} />
      <span className={`${styles.particle} ${styles.particleThree}`} />
      <span className={`${styles.particle} ${styles.particleFour}`} />

      <div className={styles.visualInner}>
        <Link href='/' className={styles.brand}>
          <Logo />
        </Link>

        <div className={styles.visualCopy}>
          <div className={styles.eyebrow}>
            <span className={styles.eyebrowDot} />
            <span>PLATFORM PENGEMBANGAN KOMPETENSI</span>
          </div>

          <Typography component='h1' className={styles.visualTitle}>
            Kembangkan kompetensi,
            <br />
            <span>buka peluang baru.</span>
          </Typography>

          <Typography className={styles.visualDescription}>
            Temukan pelatihan yang relevan, tingkatkan keterampilan, dan persiapkan diri untuk peluang yang lebih baik bersama DISKOP.
          </Typography>
        </div>

        <div className={styles.illustrationStage}>
          <div className={styles.illustrationGlow} />
          <div className={styles.illustrationRing} />
          <img src={illustration} alt='Platform pelatihan DISKOP' className={styles.illustration} />

          <div className={`${styles.floatingCard} ${styles.certificateCard}`}>
            <div className={styles.floatingIcon}><i className='tabler-certificate' /></div>
            <div className={styles.floatingContent}>
              <span>Sertifikat resmi</span>
              <small>Bukti kompetensi Anda</small>
            </div>
            <div className={styles.floatingCheck}><i className='tabler-check' /></div>
          </div>

          <div className={`${styles.floatingCard} ${styles.trainingCard}`}>
            <div className={styles.floatingIcon}><i className='tabler-school' /></div>
            <div className={styles.floatingContent}>
              <span>Pelatihan tersedia</span>
              <small>Belajar sesuai kebutuhan</small>
            </div>
          </div>

          <div className={styles.statusPill}>
            <span className={styles.statusPulse} />
            <span>Platform aktif</span>
          </div>
        </div>

        <div className={styles.trustRow}>
          {TRUST_ITEMS.map((item, idx) => (
            <div key={item.title} style={{ display: 'contents' }}>
              {idx > 0 && <div className={styles.trustDivider} />}
              <div className={styles.trustItem}>
                <div className={styles.trustIcon}><i className={item.icon} /></div>
                <div>
                  <span>{item.title}</span>
                  <small>{item.subtitle}</small>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className={styles.institution}>
          <span className={styles.institutionLine} />
          <span>Pemerintah Kota Banjarbaru</span>
        </div>
      </div>
    </section>
  )
}
