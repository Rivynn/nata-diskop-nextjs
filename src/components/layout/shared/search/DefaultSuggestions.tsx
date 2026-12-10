import Link from 'next/link'

import classnames from 'classnames'

import {
  DEFAULT_SUGGESTIONS_BY_PANEL,
  detectNavPanelFromPathname
} from '@/data/navbarNavigation'

const DefaultSuggestions = ({
  setOpen,
  pathname
}: {
  setOpen: (value: boolean) => void
  pathname?: string | null
}) => {
  const panel = detectNavPanelFromPathname(pathname)
  const sections = DEFAULT_SUGGESTIONS_BY_PANEL[panel]

  return (
    <div className='flex grow flex-wrap gap-x-[48px] gap-y-8 plb-10 pli-12 overflow-y-auto overflow-x-hidden bs-full'>
      {sections.map((section, index) => (
        <div
          key={index}
          className='flex flex-col justify-start overflow-x-hidden gap-3.5 basis-full sm:basis-[calc((100%-3rem)/2)]'
        >
          <p className='text-xs leading-[1.16667] uppercase text-textDisabled tracking-[0.8px]'>
            {section.sectionLabel}
          </p>

          <ul className='flex flex-col gap-3'>
            {section.items.map((item, i) => (
              <li key={i} className='flex'>
                <Link
                  href={item.href}
                  className='flex items-center overflow-x-hidden cursor-pointer gap-2 hover:text-primary focus-visible:text-primary focus-visible:outline-0'
                  onClick={() => setOpen(false)}
                >
                  {item.icon && <i className={classnames(item.icon, 'flex text-xl')} />}

                  <p className='text-[15px] leading-[1.4667] truncate'>{item.label}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

export default DefaultSuggestions
