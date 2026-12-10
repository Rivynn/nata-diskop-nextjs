import Link from 'next/link'

import classnames from 'classnames'

import {
  DEFAULT_SUGGESTIONS_BY_PANEL,
  detectNavPanelFromPathname
} from '@/data/navbarNavigation'

const NoResult = ({
  searchValue,
  setOpen,
  pathname
}: {
  searchValue: string
  setOpen: (value: boolean) => void
  pathname?: string | null
}) => {
  const panel = detectNavPanelFromPathname(pathname)
  const quickItems = DEFAULT_SUGGESTIONS_BY_PANEL[panel][0]?.items ?? []

  return (
    <div className='flex items-center justify-center grow flex-wrap plb-12 pli-12 overflow-y-auto overflow-x-hidden bs-full'>
      <div className='flex flex-col items-center'>
        <i className='tabler-file-alert text-[56px] mbe-2.5 text-textSecondary' />

        <p className='text-lg font-medium leading-[1.55556] mbe-8 text-center'>
          Tidak ada hasil untuk &ldquo;{searchValue}&rdquo;
        </p>

        <p className='text-[14px] leading-[1.4667] mbe-4 text-textDisabled'>
          Coba akses halaman berikut
        </p>

        <ul className='flex flex-col self-start gap-3.5'>
          {quickItems.map((item, index) => (
            <li key={index} className='flex items-center'>
              <Link
                href={item.href}
                className='flex items-center gap-2 hover:text-primary focus-visible:text-primary focus-visible:outline-0'
                onClick={() => setOpen(false)}
              >
                <i className={classnames(item.icon, 'text-xl')} />

                <p className='text-[15px] leading-[1.4667] truncate'>{item.label}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default NoResult
