'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { usePathname, useRouter } from 'next/navigation'

import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import IconButton from '@mui/material/IconButton'

import classnames from 'classnames'
import {
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from 'cmdk'
import { Description, Title } from '@radix-ui/react-dialog'

import CustomAvatar from '@core/components/mui/Avatar'
import { useSettings } from '@core/hooks/useSettings'
import useVerticalNav from '@menu/hooks/useVerticalNav'
import {
  SEARCHABLE_MENUS_BY_PANEL,
  detectNavPanelFromPathname
} from '@/data/navbarNavigation'
import type {
  NavbarSearchPayload,
  NavbarSearchTrainingResult,
  NavbarSearchUserResult
} from '@/services/navbar-search.service'
import { getInitials } from '@/utils/getInitials'

import DefaultSuggestions from './DefaultSuggestions'
import NoResult from './NoResult'

import './styles.css'

type SearchKind = 'all' | 'trainings' | 'participants' | 'users'

const PAGE_LIMIT = 5

const EMPTY_SEARCH_DATA: NavbarSearchPayload = {
  mode: 'admin',
  canSearchParticipants: false,
  canSearchAllUsers: false,
  trainings: { items: [], hasMore: false, nextOffset: 0 },
  participants: { items: [], hasMore: false, nextOffset: 0 },
  users: { items: [], hasMore: false, nextOffset: 0 }
}

const SearchItem = ({
  children,
  value,
  url,
  currentPath,
  onSelect = () => {}
}: {
  children: ReactNode
  value: string
  url: string
  currentPath: string
  onSelect?: () => void
}) => {
  return (
    <CommandItem
      onSelect={onSelect}
      value={value}
      className={classnames('mli-2 mbe-px last:mbe-0 rounded', {
        'active-searchItem': currentPath === url
      })}
    >
      {children}
    </CommandItem>
  )
}

const CommandFooter = () => {
  return (
    <div cmdk-footer=''>
      <div className='flex items-center gap-1'>
        <kbd>
          <i className='tabler-arrow-up text-base' />
        </kbd>
        <kbd>
          <i className='tabler-arrow-down text-base' />
        </kbd>
        <span>navigasi</span>
      </div>

      <div className='flex items-center gap-1'>
        <kbd>
          <i className='tabler-corner-down-left text-base' />
        </kbd>
        <span>buka</span>
      </div>

      <div className='flex items-center gap-1'>
        <kbd>esc</kbd>
        <span>tutup</span>
      </div>
    </div>
  )
}

const NavSearch = () => {
  const [open, setOpen] = useState(false)
  const [searchValue, setSearchValue] = useState('')
  const [activeKind, setActiveKind] = useState<SearchKind>('all')
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState<'trainings' | 'participants' | 'users' | null>(null)
  const [results, setResults] = useState<NavbarSearchPayload>(EMPTY_SEARCH_DATA)

  const abortRef = useRef<AbortController | null>(null)

  const router = useRouter()
  const pathName = usePathname()
  const { settings } = useSettings()
  const { isBreakpointReached } = useVerticalNav()

  const panel = detectNavPanelFromPathname(pathName)
  const isAdminOrStaff = panel === 'admin' || panel === 'staff'
  const isTrainer = panel === 'trainer'

  const navigateTo = useCallback(
    (url: string) => {
      if (url.startsWith('http')) {
        window.open(url, '_blank')
      } else {
        router.push(url)
      }
      setOpen(false)
    },
    [router]
  )

  const matchedMenus = useMemo(() => {
    const q = searchValue.trim().toLowerCase()
    if (!q || activeKind !== 'all') return []
    const menuItems = SEARCHABLE_MENUS_BY_PANEL[panel] ?? []
    return menuItems
      .filter(
        m =>
          m.name.toLowerCase().includes(q) ||
          m.section.toLowerCase().includes(q) ||
          (m.keywords && m.keywords.toLowerCase().includes(q))
      )
      .slice(0, 4)
  }, [activeKind, panel, searchValue])

  const shouldQueryBackend = open && (searchValue.trim().length > 0 || activeKind !== 'all')

  const fetchBatch = useCallback(
    async (params: {
      query: string
      kind: SearchKind
      trainingOffset?: number
      participantOffset?: number
      userOffset?: number
      appendKey?: 'trainings' | 'participants' | 'users'
    }) => {
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      if (params.appendKey) {
        setLoadingMore(params.appendKey)
      } else {
        setLoading(true)
      }

      try {
        const qs = new URLSearchParams({
          q: params.query.trim(),
          panel,
          kind: params.kind,
          limit: String(PAGE_LIMIT),
          trainingOffset: String(params.trainingOffset ?? 0),
          participantOffset: String(params.participantOffset ?? 0),
          userOffset: String(params.userOffset ?? 0)
        })

        const res = await fetch(`/api/search?${qs.toString()}`, {
          cache: 'no-store',
          credentials: 'include',
          signal: controller.signal
        })

        if (!res.ok) return
        const json = await res.json().catch(() => null)
        if (!json?.success || !json?.data || controller.signal.aborted) return

        const payload = json.data as NavbarSearchPayload

        if (params.appendKey === 'trainings') {
          setResults(prev => ({
            ...payload,
            trainings: {
              items: [...prev.trainings.items, ...payload.trainings.items],
              hasMore: payload.trainings.hasMore,
              nextOffset: payload.trainings.nextOffset
            },
            participants: prev.participants,
            users: prev.users
          }))
        } else if (params.appendKey === 'participants') {
          setResults(prev => ({
            ...payload,
            trainings: prev.trainings,
            participants: {
              items: [...prev.participants.items, ...payload.participants.items],
              hasMore: payload.participants.hasMore,
              nextOffset: payload.participants.nextOffset
            },
            users: prev.users
          }))
        } else if (params.appendKey === 'users') {
          setResults(prev => ({
            ...payload,
            trainings: prev.trainings,
            participants: prev.participants,
            users: {
              items: [...prev.users.items, ...payload.users.items],
              hasMore: payload.users.hasMore,
              nextOffset: payload.users.nextOffset
            }
          }))
        } else {
          setResults(payload)
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
          setLoadingMore(null)
        }
      }
    },
    [panel]
  )

  // Debounced incremental fetch (250ms)
  useEffect(() => {
    if (!shouldQueryBackend) {
      setResults(EMPTY_SEARCH_DATA)
      setLoading(false)
      return
    }

    const timer = window.setTimeout(() => {
      void fetchBatch({
        query: searchValue,
        kind: activeKind
      })
    }, 250)

    return () => {
      window.clearTimeout(timer)
    }
  }, [activeKind, fetchBatch, searchValue, shouldQueryBackend])

  // Keyboard shortcut Cmd/Ctrl + K + custom trigger event from ShortcutsDropdown
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen(prev => !prev)
      }
    }

    const openSearchEvent = (e: Event) => {
      const custom = e as CustomEvent<{ kind?: SearchKind }>
      if (custom.detail?.kind) {
        setActiveKind(custom.detail.kind)
      }
      setOpen(true)
    }

    document.addEventListener('keydown', down)
    window.addEventListener('nata:open-navbar-search', openSearchEvent)

    return () => {
      document.removeEventListener('keydown', down)
      window.removeEventListener('nata:open-navbar-search', openSearchEvent)
    }
  }, [])

  // Reset saat dialog ditutup
  useEffect(() => {
    if (!open) {
      abortRef.current?.abort()
      setSearchValue('')
      setActiveKind('all')
      setResults(EMPTY_SEARCH_DATA)
    }
  }, [open])

  const hasAnyResult =
    matchedMenus.length > 0 ||
    results.trainings.items.length > 0 ||
    results.participants.items.length > 0 ||
    results.users.items.length > 0

  const renderUserSection = (
    heading: string,
    items: NavbarSearchUserResult[],
    hasMore: boolean,
    nextOffset: number,
    appendKey: 'participants' | 'users'
  ) => {
    if (items.length === 0) return null

    return (
      <CommandGroup heading={heading} className='text-xs'>
        {items.map(u => (
          <SearchItem
            key={`${appendKey}-${u.id}`}
            currentPath={pathName}
            url={u.href}
            value={`${appendKey}-${u.id}-${u.fullName}`}
            onSelect={() => navigateTo(u.href)}
          >
            <CustomAvatar
              src={u.avatarUrl || undefined}
              alt={u.fullName}
              size={30}
              skin='light'
              color={u.isParticipant ? 'primary' : 'info'}
            >
              {getInitials(u.fullName)}
            </CustomAvatar>

            <div className='min-is-0 flex-1'>
              <div className='flex items-center gap-2'>
                <span className='font-medium truncate text-textPrimary'>{u.fullName}</span>
                <Chip
                  size='small'
                  variant='tonal'
                  color={u.isParticipant ? 'primary' : 'secondary'}
                  label={u.roleLabel}
                  className='bs-5 text-[11px]'
                />
              </div>
              <div className='text-xs text-textSecondary truncate'>{u.subtitle}</div>
            </div>

            <i className='tabler-arrow-up-right text-base text-textDisabled' />
          </SearchItem>
        ))}

        {hasMore && (
          <div className='mli-2 mbs-1 mbe-2'>
            <button
              type='button'
              disabled={loadingMore === appendKey}
              onClick={() =>
                fetchBatch({
                  query: searchValue,
                  kind: appendKey,
                  participantOffset: appendKey === 'participants' ? nextOffset : 0,
                  userOffset: appendKey === 'users' ? nextOffset : 0,
                  appendKey
                })
              }
              className='is-full py-1.5 px-3 text-xs font-medium rounded border border-dashed text-primary hover:bg-actionHover flex items-center justify-center gap-1.5 cursor-pointer'
            >
              {loadingMore === appendKey ? (
                <CircularProgress size={14} />
              ) : (
                <i className='tabler-chevrons-down text-sm' />
              )}
              Muat 5 berikutnya
            </button>
          </div>
        )}
      </CommandGroup>
    )
  }

  const renderTrainingSection = (items: NavbarSearchTrainingResult[]) => {
    if (items.length === 0) return null

    return (
      <CommandGroup heading='PELATIHAN' className='text-xs'>
        {items.map(t => (
          <SearchItem
            key={`training-${t.id}`}
            currentPath={pathName}
            url={t.href}
            value={`training-${t.id}-${t.title}`}
            onSelect={() => navigateTo(t.href)}
          >
            <i className='tabler-school text-xl text-primary shrink-0' />

            <div className='min-is-0 flex-1'>
              <div className='flex items-center gap-2'>
                <span className='font-medium truncate text-textPrimary'>{t.title}</span>
                <Chip
                  size='small'
                  variant='outlined'
                  label={t.code}
                  className='bs-5 text-[11px]'
                />
              </div>
              <div className='text-xs text-textSecondary truncate'>
                {[t.categoryName, t.batchLabel, t.status].filter(Boolean).join(' • ')}
              </div>
            </div>

            <i className='tabler-arrow-up-right text-base text-textDisabled' />
          </SearchItem>
        ))}

        {results.trainings.hasMore && (
          <div className='mli-2 mbs-1 mbe-2'>
            <button
              type='button'
              disabled={loadingMore === 'trainings'}
              onClick={() =>
                fetchBatch({
                  query: searchValue,
                  kind: 'trainings',
                  trainingOffset: results.trainings.nextOffset,
                  appendKey: 'trainings'
                })
              }
              className='is-full py-1.5 px-3 text-xs font-medium rounded border border-dashed text-primary hover:bg-actionHover flex items-center justify-center gap-1.5 cursor-pointer'
            >
              {loadingMore === 'trainings' ? (
                <CircularProgress size={14} />
              ) : (
                <i className='tabler-chevrons-down text-sm' />
              )}
              Muat 5 pelatihan berikutnya
            </button>
          </div>
        )}
      </CommandGroup>
    )
  }

  const kindChips: { key: SearchKind; label: string; icon: string }[] = [
    { key: 'all', label: 'Semua', icon: 'tabler-apps' },
    { key: 'trainings', label: 'Pelatihan', icon: 'tabler-school' },
    ...(isAdminOrStaff
      ? [
          { key: 'participants' as const, label: 'Profil Peserta', icon: 'tabler-user-scan' },
          { key: 'users' as const, label: 'Seluruh Pengguna', icon: 'tabler-users-group' }
        ]
      : isTrainer
        ? [{ key: 'participants' as const, label: 'Peserta Kelas', icon: 'tabler-users' }]
        : [])
  ]

  return (
    <>
      {isBreakpointReached || settings.layout === 'horizontal' ? (
        <IconButton className='text-textPrimary' onClick={() => setOpen(true)}>
          <i className='tabler-search text-2xl' />
        </IconButton>
      ) : (
        <div
          className='flex items-center gap-2 cursor-pointer'
          onClick={() => setOpen(true)}
        >
          <IconButton className='text-textPrimary' onClick={() => setOpen(true)}>
            <i className='tabler-search text-2xl' />
          </IconButton>

          <div className='whitespace-nowrap select-none text-textDisabled'>
            Cari Pelatihan{isAdminOrStaff ? ' / Profil' : ''} ⌘K
          </div>
        </div>
      )}

      <CommandDialog open={open} onOpenChange={setOpen} shouldFilter={false}>
        <div className='flex items-center justify-between border-be pli-4 plb-3 gap-2'>
          <Title hidden />
          <Description hidden />

          {loading ? (
            <CircularProgress size={18} className='shrink-0' />
          ) : (
            <i className='tabler-search shrink-0' />
          )}

          <CommandInput
            placeholder={
              isAdminOrStaff
                ? 'Cari pelatihan, profil peserta, seluruh pengguna, atau menu...'
                : isTrainer
                  ? 'Cari pelatihan diampu, peserta kelas, atau menu...'
                  : 'Cari pelatihan atau menu...'
            }
            value={searchValue}
            onValueChange={setSearchValue}
          />

          <span className='text-textDisabled text-xs'>[esc]</span>

          <i className='tabler-x cursor-pointer' onClick={() => setOpen(false)} />
        </div>

        {/* Filter Kategori Pencarian Berkala */}
        <div className='flex flex-wrap items-center gap-1.5 px-4 py-2 border-be bg-actionHover/30'>
          {kindChips.map(chip => (
            <Chip
              key={chip.key}
              size='small'
              clickable
              variant={activeKind === chip.key ? 'filled' : 'tonal'}
              color={activeKind === chip.key ? 'primary' : 'secondary'}
              icon={<i className={`${chip.icon} text-sm`} />}
              label={chip.label}
              onClick={() => setActiveKind(chip.key)}
            />
          ))}
        </div>

        <CommandList>
          {shouldQueryBackend ? (
            loading && !hasAnyResult ? (
              <div className='flex items-center justify-center gap-2 py-12 text-textSecondary'>
                <CircularProgress size={20} />
                <span className='text-sm'>Mencari data...</span>
              </div>
            ) : hasAnyResult ? (
              <>
                {matchedMenus.length > 0 && (
                  <CommandGroup heading='HALAMAN & MENU' className='text-xs'>
                    {matchedMenus.map(menu => (
                      <SearchItem
                        key={menu.id}
                        currentPath={pathName}
                        url={menu.url}
                        value={`menu-${menu.id}`}
                        onSelect={() => navigateTo(menu.url)}
                      >
                        <i className={classnames('text-xl text-textSecondary', menu.icon)} />
                        <div className='min-is-0 flex-1'>
                          <div className='font-medium truncate'>{menu.name}</div>
                          <div className='text-xs text-textDisabled truncate'>{menu.section}</div>
                        </div>
                      </SearchItem>
                    ))}
                  </CommandGroup>
                )}

                {renderTrainingSection(results.trainings.items)}

                {renderUserSection(
                  isTrainer ? 'PESERTA KELAS' : 'PROFIL PESERTA',
                  results.participants.items,
                  results.participants.hasMore,
                  results.participants.nextOffset,
                  'participants'
                )}

                {results.canSearchAllUsers &&
                  renderUserSection(
                    'SELURUH PENGGUNA',
                    results.users.items,
                    results.users.hasMore,
                    results.users.nextOffset,
                    'users'
                  )}
              </>
            ) : (
              <NoResult
                searchValue={searchValue || activeKind}
                setOpen={setOpen}
                pathname={pathName}
              />
            )
          ) : (
            <DefaultSuggestions setOpen={setOpen} pathname={pathName} />
          )}
        </CommandList>

        <CommandFooter />
      </CommandDialog>
    </>
  )
}

export default NavSearch
