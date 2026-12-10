'use client'

// React Imports
import { useEffect, useMemo, useState } from 'react'

// Next Imports
import { useRouter } from 'next/navigation'

// MUI Imports
import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import AvatarGroup from '@mui/material/AvatarGroup'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Skeleton from '@mui/material/Skeleton'
import TablePagination from '@mui/material/TablePagination'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import Tooltip from '@mui/material/Tooltip'
import type { TextFieldProps } from '@mui/material/TextField'

// Third-party Imports
import classnames from 'classnames'
import Swal from 'sweetalert2'
import { rankItem } from '@tanstack/match-sorter-utils'

import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
  getFilteredRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFacetedMinMaxValues,
  getPaginationRowModel,
  getSortedRowModel
} from '@tanstack/react-table'

import type { ColumnDef, FilterFn } from '@tanstack/react-table'
import type { RankingInfo } from '@tanstack/match-sorter-utils'

// Hook & Component Imports
import {
  useExpertises,
  type ExpertiseInstructorType,
  type ExpertisePayload,
  type InstructorExpertiseType
} from '@/hooks/useExpertises'
import AddExpertiseDrawer from './AddExpertiseDrawer'
import OptionMenu from '@core/components/option-menu'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponent'

// Style Imports
import tableStyles from '@core/styles/table.module.css'

export type { ExpertiseInstructorType, InstructorExpertiseType }

declare module '@tanstack/table-core' {
  interface FilterFns {
    fuzzy: FilterFn<unknown>
  }

  interface FilterMeta {
    itemRank: RankingInfo
  }
}

type ExpertiseWithActionsType = InstructorExpertiseType & {
  actions?: string
}

type ExpertiseFormMode = 'create' | 'edit'

type AssignInstructorDialogProps = {
  open: boolean
  expertise: InstructorExpertiseType | null
  instructors: ExpertiseInstructorType[]
  submitting: boolean
  onClose: () => void
  onAssign: (expertise: InstructorExpertiseType, instructorIds: string[]) => Promise<void>
  onOpenInstructorsPage: (slug: string) => void
}

const AssignInstructorDialog = ({
                                  open,
                                  expertise,
                                  instructors,
                                  submitting,
                                  onClose,
                                  onAssign,
                                  onOpenInstructorsPage
                                }: AssignInstructorDialogProps) => {
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  useEffect(() => {
    if (open && expertise) {
      setSearch('')
      setSelectedIds(expertise.instructors.map(item => item.id))
    }
  }, [open, expertise])

  const filteredInstructors = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return instructors

    return instructors.filter(item => item.name.toLowerCase().includes(q))
  }, [instructors, search])

  const toggleInstructor = (id: string) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]))
  }

  const handleSubmit = async () => {
    if (!expertise || selectedIds.length === 0) return
    await onAssign(expertise, selectedIds)
  }

  if (!expertise) return null

  return (
    <Dialog
      open={open}
      onClose={submitting ? undefined : onClose}
      maxWidth='sm'
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 2.5,
          border: '1px solid var(--mui-palette-divider)'
        }
      }}
    >
      <DialogTitle className='flex items-start justify-between gap-3 pb-3'>
        <div className='flex items-center gap-3'>
          <Box
            className='flex items-center justify-center rounded-lg bs-10 is-10 shrink-0'
            sx={{
              backgroundColor: 'var(--mui-palette-warning-lightOpacity)',
              color: 'var(--mui-palette-warning-main)'
            }}
          >
            <i className='tabler-user-plus text-xl' />
          </Box>

          <div>
            <Typography variant='h6' className='font-semibold'>
              Tugaskan Pelatih — {expertise.name}
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              Pilih pelatih yang memiliki kompetensi pada bidang ini
            </Typography>
          </div>
        </div>

        <IconButton size='small' onClick={onClose} disabled={submitting}>
          <i className='tabler-x' />
        </IconButton>
      </DialogTitle>

      <Divider />

      <DialogContent className='flex flex-col gap-4 pt-4'>
        <Alert
          severity='warning'
          variant='outlined'
          icon={<i className='tabler-alert-triangle text-xl' />}
          sx={{
            backgroundColor: 'color-mix(in srgb, var(--mui-palette-warning-main) 6%, transparent)',
            borderColor: 'color-mix(in srgb, var(--mui-palette-warning-main) 28%, transparent)'
          }}
        >
          <div className='flex flex-col gap-1'>
            <Typography variant='body2' className='font-semibold'>
              Belum ada pelatih aktif untuk keahlian {expertise.name}
            </Typography>
            <Typography variant='caption' color='text.secondary'>
              Terdapat <strong>{expertise.totalTrainings.toLocaleString('id-ID')} pelatihan</strong>{' '}
              terkait keahlian ini. Menugaskan pelatih membantu kelancaran jadwal dan pendampingan.
            </Typography>
          </div>
        </Alert>

        <div className='flex items-center justify-between gap-2'>
          <CustomTextField
            fullWidth
            size='small'
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder='Cari nama pelatih...'
            disabled={submitting}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position='start'>
                    <i className='tabler-search text-textSecondary' />
                  </InputAdornment>
                )
              }
            }}
          />

          <Chip
            size='small'
            color={selectedIds.length > 0 ? 'primary' : 'default'}
            variant='tonal'
            label={`${selectedIds.length} dipilih`}
            className='shrink-0 font-semibold'
          />
        </div>

        <Box
          className='flex flex-col divide-y rounded-lg overflow-y-auto'
          sx={{
            maxHeight: 280,
            border: '1px solid var(--mui-palette-divider)',
            borderColor: 'var(--mui-palette-divider)'
          }}
        >
          {filteredInstructors.length === 0 ? (
            <div className='flex flex-col items-center justify-center py-8 px-4 text-center'>
              <i className='tabler-user-search text-2xl text-textSecondary mbe-1' />
              <Typography variant='body2' className='font-medium'>
                Pelatih tidak ditemukan
              </Typography>
              <Typography variant='caption' color='text.secondary'>
                Coba kata kunci lain atau buka halaman SDM Pelatih.
              </Typography>
            </div>
          ) : (
            filteredInstructors.map(instructor => {
              const checked = selectedIds.includes(instructor.id)

              return (
                <div
                  key={instructor.id}
                  onClick={() => !submitting && toggleInstructor(instructor.id)}
                  className={classnames(
                    'flex items-center justify-between gap-3 px-3.5 py-2.5 cursor-pointer transition-colors',
                    checked ? 'bg-primaryLightOpacity' : 'hover:bg-actionHover'
                  )}
                  style={{
                    backgroundColor: checked
                      ? 'var(--mui-palette-primary-lightOpacity)'
                      : undefined
                  }}
                >
                  <div className='flex items-center gap-3 min-is-0'>
                    <Checkbox
                      size='small'
                      checked={checked}
                      onChange={() => toggleInstructor(instructor.id)}
                      onClick={e => e.stopPropagation()}
                      disabled={submitting}
                    />
                    <Avatar
                      src={instructor.avatar}
                      alt={instructor.name}
                      className='bs-9 is-9 shrink-0'
                    />
                    <Typography variant='body2' className='font-medium truncate'>
                      {instructor.name}
                    </Typography>
                  </div>

                  {checked && (
                    <Chip size='small' color='primary' variant='tonal' label='Terpilih' />
                  )}
                </div>
              )
            })
          )}
        </Box>
      </DialogContent>

      <Divider />

      <DialogActions className='flex flex-wrap items-center justify-between gap-2 px-6 py-3.5'>
        <Button
          variant='text'
          color='secondary'
          size='small'
          startIcon={<i className='tabler-external-link' />}
          onClick={() => {
            onClose()
            onOpenInstructorsPage(expertise.slug)
          }}
          disabled={submitting}
        >
          Buka Halaman Pelatih
        </Button>

        <div className='flex items-center gap-2'>
          <Button variant='outlined' color='secondary' onClick={onClose} disabled={submitting}>
            Batal
          </Button>
          <Button
            variant='contained'
            disabled={submitting || selectedIds.length === 0}
            startIcon={
              submitting ? <i className='tabler-loader-2 animate-spin' /> : <i className='tabler-check' />
            }
            onClick={() => void handleSubmit()}
          >
            {submitting ? 'Menyimpan...' : `Simpan (${selectedIds.length})`}
          </Button>
        </div>
      </DialogActions>
    </Dialog>
  )
}

const fuzzyFilter: FilterFn<any> = (row, columnId, value, addMeta) => {
  const itemRank = rankItem(row.getValue(columnId), value)
  addMeta({ itemRank })
  return itemRank.passed
}

const DebouncedInput = ({
                          value: initialValue,
                          onChange,
                          debounce = 500,
                          ...props
                        }: {
  value: string | number
  onChange: (value: string | number) => void
  debounce?: number
} & Omit<TextFieldProps, 'onChange'>) => {
  const [value, setValue] = useState(initialValue)

  useEffect(() => {
    setValue(initialValue)
  }, [initialValue])

  useEffect(() => {
    const timeout = setTimeout(() => {
      onChange(value)
    }, debounce)

    return () => clearTimeout(timeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  return (
    <CustomTextField
      {...props}
      value={value}
      onChange={e => setValue(e.target.value)}
    />
  )
}

const ExpertiseSkeletonRows = ({ rows = 6 }: { rows?: number }) => {
  return (
    <tbody>
    {Array.from({ length: rows }).map((_, rowIdx) => (
      <tr key={`exp-skel-${rowIdx}`}>
        <td>
          <Skeleton variant='rounded' width={20} height={20} />
        </td>
        <td>
          <div className='flex items-center gap-3'>
            <Skeleton variant='rounded' width={40} height={40} />
            <div className='flex flex-col gap-1'>
              <Skeleton variant='text' width={140} height={20} />
              <Skeleton variant='text' width={100} height={15} />
            </div>
          </div>
        </td>
        <td>
          <div className='flex items-center gap-2'>
            <Skeleton variant='circular' width={32} height={32} />
            <Skeleton variant='circular' width={32} height={32} />
            <Skeleton variant='text' width={70} height={20} />
          </div>
        </td>
        <td>
          <Skeleton variant='rounded' width={44} height={26} />
        </td>
        <td>
          <div className='flex items-center gap-1'>
            <Skeleton variant='rounded' width={32} height={32} />
            <Skeleton variant='rounded' width={32} height={32} />
          </div>
        </td>
      </tr>
    ))}
    </tbody>
  )
}

const columnHelper = createColumnHelper<ExpertiseWithActionsType>()

const ExpertiseTable = () => {
  const router = useRouter()

  const {
    expertises,
    availableInstructors,
    loading,
    submitting,
    error,
    createExpertise,
    updateExpertise,
    deleteExpertise
  } = useExpertises()

  const [addExpertiseOpen, setAddExpertiseOpen] = useState(false)
  const [selectedExpertise, setSelectedExpertise] = useState<InstructorExpertiseType | null>(null)
  const [expertiseFormMode, setExpertiseFormMode] = useState<ExpertiseFormMode>('create')
  const [assignDialogOpen, setAssignDialogOpen] = useState(false)
  const [targetExpertiseForAssign, setTargetExpertiseForAssign] =
    useState<InstructorExpertiseType | null>(null)
  const [rowSelection, setRowSelection] = useState({})
  const [globalFilter, setGlobalFilter] = useState('')
  const [actionError, setActionError] = useState<string | null>(null)

  const openCreateDrawer = () => {
    setActionError(null)
    setSelectedExpertise(null)
    setExpertiseFormMode('create')
    setAddExpertiseOpen(true)
  }

  const openEditDrawer = (expertise: InstructorExpertiseType) => {
    setActionError(null)
    setSelectedExpertise(expertise)
    setExpertiseFormMode('edit')
    setAddExpertiseOpen(true)
  }

  const handleCloseDrawer = () => {
    setAddExpertiseOpen(false)
    setSelectedExpertise(null)
    setExpertiseFormMode('create')
  }

  const handleTrainerRequirement = (expertise: InstructorExpertiseType) => {
    setActionError(null)
    setTargetExpertiseForAssign(expertise)
    setAssignDialogOpen(true)
  }

  const handleCloseAssignDialog = () => {
    setAssignDialogOpen(false)
    setTargetExpertiseForAssign(null)
  }

  const handleAssignInstructors = async (
    expertise: InstructorExpertiseType,
    instructorIds: string[]
  ) => {
    setActionError(null)

    const payload: Partial<ExpertisePayload> = {
      name: expertise.name,
      slug: expertise.slug,
      instructorIds
    }

    const res = await updateExpertise(expertise.id, payload)

    if (!res.ok) {
      setActionError(res.message || 'Gagal menugaskan pelatih ke keahlian.')
      return
    }

    handleCloseAssignDialog()

    await Swal.fire({
      title: 'Pelatih ditugaskan',
      text: `${instructorIds.length} pelatih berhasil dihubungkan ke keahlian ${expertise.name}.`,
      icon: 'success',
      confirmButtonText: 'Selesai',
      confirmButtonColor: '#16805A'
    })
  }

  const handleDelete = async (expertise: InstructorExpertiseType) => {
    setActionError(null)

    if (expertise.totalInstructors > 0) {
      await Swal.fire({
        title: 'Keahlian masih digunakan',
        html: `
          <div style="line-height:1.7;">
            Keahlian <strong>${expertise.name}</strong> masih digunakan oleh <strong>${expertise.totalInstructors}</strong> pelatih.
            <br /><br />
            Untuk menjaga histori data, keahlian ini tidak dapat dihapus.
          </div>
        `,
        icon: 'warning',
        confirmButtonText: 'Mengerti'
      })
      return
    }

    const confirm = await Swal.fire({
      title: 'Hapus keahlian?',
      html: `
        <div style="line-height:1.7;">
          Keahlian <strong>${expertise.name}</strong> akan dihapus.
          <br />
          Tindakan ini tidak dapat dibatalkan.
        </div>
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Hapus',
      cancelButtonText: 'Batal',
      reverseButtons: true,
      focusCancel: true
    })

    if (!confirm.isConfirmed) return

    const res = await deleteExpertise(expertise.id)

    if (!res.ok) {
      setActionError(res.message || 'Gagal menghapus keahlian pelatih.')
      return
    }

    await Swal.fire({
      title: 'Keahlian dihapus',
      text: res.message,
      icon: 'success',
      confirmButtonText: 'Selesai',
      confirmButtonColor: '#16805A'
    })
  }

  const columns = useMemo<ColumnDef<ExpertiseWithActionsType, any>[]>(
    () => [
      {
        id: 'select',
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllRowsSelected()}
            indeterminate={table.getIsSomeRowsSelected()}
            onChange={table.getToggleAllRowsSelectedHandler()}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            disabled={!row.getCanSelect()}
            indeterminate={row.getIsSomeSelected()}
            onChange={row.getToggleSelectedHandler()}
          />
        )
      },
      columnHelper.accessor('name', {
        header: 'Keahlian',
        cell: ({ row }) => {
          const expertise = row.original
          const firstLetter = expertise.name.charAt(0).toUpperCase()

          return (
            <div className='flex items-center gap-3 min-is-0'>
              <div
                className='flex items-center justify-center shrink-0 rounded-lg bs-10 is-10 font-semibold text-primary'
                style={{
                  background: 'color-mix(in srgb, var(--mui-palette-primary-main) 10%, transparent)'
                }}
              >
                {firstLetter}
              </div>

              <div className='flex flex-col min-is-0'>
                <Typography color='text.primary' className='font-semibold truncate'>
                  {expertise.name}
                </Typography>

                <Typography variant='caption' color='text.secondary' className='truncate'>
                  {expertise.slug}
                </Typography>
              </div>
            </div>
          )
        }
      }),
      columnHelper.accessor('totalInstructors', {
        header: 'Pelatih',
        cell: ({ row }) => {
          const expertise = row.original

          if (expertise.totalInstructors === 0) {
            return (
              <Tooltip
                title='Klik untuk memberi peringatan & memilih pelatih untuk keahlian ini'
                arrow
                placement='top'
              >
                <Button
                  size='small'
                  color='warning'
                  variant='tonal'
                  onClick={() => handleTrainerRequirement(expertise)}
                  className='normal-case font-semibold'
                  sx={{
                    border: '1px solid color-mix(in srgb, var(--mui-palette-warning-main) 28%, transparent)',
                    '&:hover': {
                      transform: 'translateY(-1px)'
                    }
                  }}
                >
                  <i className='tabler-alert-triangle text-base mie-1.5' />
                  Butuh Pelatih
                </Button>
              </Tooltip>
            )
          }

          const visibleInstructors = expertise.instructors.slice(0, 3)

          return (
            <div className='flex items-center gap-3'>
              <AvatarGroup
                total={expertise.totalInstructors}
                sx={{
                  '& .MuiAvatar-root': {
                    width: '2.1rem',
                    height: '2.1rem',
                    fontSize: '0.875rem',
                    border: '2px solid var(--mui-palette-background-paper)',
                    transition: 'transform 180ms ease'
                  },
                  '& .MuiAvatar-root:hover': {
                    transform: 'translateY(-3px)'
                  }
                }}
                className='items-center pull-up'
              >
                {visibleInstructors.map((instructor, index) => (
                  <Tooltip
                    key={`${instructor.id}-${instructor.name}-${index}`}
                    title={instructor.name}
                    arrow
                    placement='top'
                  >
                    <Avatar src={instructor.avatar} alt={instructor.name} />
                  </Tooltip>
                ))}
              </AvatarGroup>

              <div className='flex flex-col'>
                <Typography variant='body2' color='text.primary' className='font-medium'>
                  {expertise.totalInstructors}
                </Typography>

                <Typography variant='caption' color='text.secondary'>
                  Pelatih
                </Typography>
              </div>
            </div>
          )
        }
      }),
      columnHelper.accessor('totalTrainings', {
        header: 'Pelatihan',
        cell: ({ row }) => (
          <div className='flex items-center'>
            <span
              className='inline-flex items-center justify-center rounded-md px-2.5 py-1 text-sm font-semibold'
              style={{
                background: 'color-mix(in srgb, var(--mui-palette-primary-main) 9%, transparent)',
                color: 'var(--mui-palette-primary-main)'
              }}
            >
              {row.original.totalTrainings.toLocaleString('id-ID')}
            </span>
          </div>
        )
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Aksi',
        cell: ({ row }) => {
          const expertise = row.original

          return (
            <div className='flex items-center'>
              <IconButton
                size='small'
                disabled={submitting}
                aria-label={`Edit ${expertise.name}`}
                onClick={() => openEditDrawer(expertise)}
                sx={{
                  transition: 'all 180ms ease',
                  '&:hover': {
                    backgroundColor: 'var(--mui-palette-primary-lightOpacity)',
                    color: 'var(--mui-palette-primary-main)'
                  }
                }}
              >
                <i className='tabler-edit' />
              </IconButton>

              <OptionMenu
                iconButtonProps={{ size: 'medium', disabled: submitting }}
                iconClassName='text-textSecondary'
                options={[
                  {
                    text: 'Pilih / Tugaskan Pelatih',
                    icon: 'tabler-user-plus',
                    menuItemProps: {
                      onClick: () => handleTrainerRequirement(expertise)
                    }
                  },
                  {
                    text: 'Lihat Pelatih',
                    icon: 'tabler-users',
                    menuItemProps: {
                      onClick: () =>
                        router.push(`/admin/instructors?expertise=${expertise.slug}`)
                    }
                  },
                  {
                    text: 'Hapus',
                    icon: 'tabler-trash',
                    menuItemProps: {
                      className: 'text-error',
                      onClick: () => void handleDelete(expertise)
                    }
                  }
                ]}
              />
            </div>
          )
        },
        enableSorting: false
      })
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [router, submitting]
  )

  const sortedData = useMemo(() => {
    return [...expertises].sort((a, b) =>
      a.name.localeCompare(b.name, 'id', { sensitivity: 'base' })
    )
  }, [expertises])

  const table = useReactTable({
    data: sortedData,
    columns,
    filterFns: { fuzzy: fuzzyFilter },
    state: { rowSelection, globalFilter },
    initialState: { pagination: { pageSize: 10 } },
    enableRowSelection: true,
    globalFilterFn: fuzzyFilter,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    onGlobalFilterChange: setGlobalFilter,
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    getFacetedMinMaxValues: getFacetedMinMaxValues()
  })

  return (
    <>
      <Card
        className='overflow-hidden'
        sx={{
          border: '1px solid var(--mui-palette-divider)',
          boxShadow: '0 4px 18px rgba(0, 0, 0, 0.035)',
          '& tbody tr': {
            transition: 'background-color 180ms ease, box-shadow 180ms ease'
          },
          '& tbody tr:hover': {
            backgroundColor: 'var(--mui-palette-action-hover)'
          },
          '& tbody tr.selected': {
            backgroundColor: 'var(--mui-palette-primary-lightOpacity)'
          }
        }}
      >
        <div
          className='relative flex flex-wrap items-center justify-between gap-4 p-6'
          style={{ borderBottom: '1px solid var(--mui-palette-divider)' }}
        >
          <div
            className='absolute top-0 left-0 bs-[3px] is-full'
            style={{
              background: 'linear-gradient(90deg, var(--mui-palette-primary-main), transparent)'
            }}
          />

          <div className='flex flex-col gap-1'>
            <div className='flex items-center gap-2'>
              <Typography variant='h5' color='text.primary' className='font-semibold'>
                Keahlian Pelatih
              </Typography>

              <span
                className='inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide'
                style={{
                  color: 'var(--mui-palette-primary-main)',
                  background: 'color-mix(in srgb, var(--mui-palette-primary-main) 9%, transparent)'
                }}
              >
                Master Data
              </span>
            </div>

            <Typography variant='body2' color='text.secondary'>
              Kelola bidang keahlian yang dimiliki tenaga pelatih DISKOP.
            </Typography>
          </div>

          <Button
            variant='contained'
            disabled={loading || submitting}
            startIcon={<i className='tabler-plus' />}
            onClick={openCreateDrawer}
            sx={{
              boxShadow:
                '0 6px 14px color-mix(in srgb, var(--mui-palette-primary-main) 22%, transparent)'
            }}
          >
            Tambah Keahlian
          </Button>
        </div>

        {(error || actionError) && !loading && (
          <div className='px-6 pt-4'>
            <Alert severity='error' onClose={actionError ? () => setActionError(null) : undefined}>
              {actionError || error}
            </Alert>
          </div>
        )}

        <div
          className='flex flex-wrap items-center justify-between gap-4 p-6'
          style={{
            background: 'color-mix(in srgb, var(--mui-palette-background-default) 45%, transparent)',
            borderBottom: '1px solid var(--mui-palette-divider)'
          }}
        >
          <div className='relative max-sm:is-full'>
            <i
              className='tabler-search absolute top-1/2 -translate-y-1/2 text-textSecondary'
              style={{ left: '12px', zIndex: 1 }}
            />

            <DebouncedInput
              disabled={loading}
              value={globalFilter ?? ''}
              onChange={value => setGlobalFilter(String(value))}
              placeholder='Cari keahlian...'
              className='max-sm:is-full'
              sx={{
                '& .MuiInputBase-root': {
                  paddingInlineStart: '36px',
                  minWidth: '260px'
                }
              }}
            />
          </div>

          <div className='flex items-center gap-3'>
            <Typography variant='body2' color='text.secondary' className='max-sm:hidden'>
              Tampilkan
            </Typography>

            <CustomTextField
              select
              disabled={loading}
              value={table.getState().pagination.pageSize}
              onChange={e => table.setPageSize(Number(e.target.value))}
              className='is-[82px]'
              size='small'
            >
              <MenuItem value='10'>10</MenuItem>
              <MenuItem value='15'>15</MenuItem>
              <MenuItem value='25'>25</MenuItem>
            </CustomTextField>
          </div>
        </div>

        <div className='overflow-x-auto'>
          <table className={tableStyles.table}>
            <thead>
            {table.getHeaderGroups().map(headerGroup => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <th key={header.id}>
                    {header.isPlaceholder ? null : (
                      <div
                        className={classnames({
                          'flex items-center': header.column.getIsSorted(),
                          'cursor-pointer select-none': header.column.getCanSort()
                        })}
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}

                        {{
                          asc: <i className='tabler-chevron-up text-xl' />,
                          desc: <i className='tabler-chevron-down text-xl' />
                        }[header.column.getIsSorted() as 'asc' | 'desc'] ?? null}
                      </div>
                    )}
                  </th>
                ))}
              </tr>
            ))}
            </thead>

            {loading ? (
              <ExpertiseSkeletonRows rows={6} />
            ) : table.getFilteredRowModel().rows.length === 0 ? (
              <tbody>
              <tr>
                <td colSpan={table.getVisibleFlatColumns().length} className='text-center'>
                  <div className='flex flex-col items-center justify-center py-12'>
                    <div
                      className='flex items-center justify-center rounded-full bs-12 is-12 mbe-3'
                      style={{ background: 'var(--mui-palette-action-hover)' }}
                    >
                      <i className='tabler-search-off text-2xl text-textSecondary' />
                    </div>

                    <Typography color='text.primary' className='font-semibold'>
                      Keahlian tidak ditemukan
                    </Typography>

                    <Typography variant='body2' color='text.secondary'>
                      Coba gunakan kata kunci pencarian lain.
                    </Typography>
                  </div>
                </td>
              </tr>
              </tbody>
            ) : (
              <tbody>
              {table.getRowModel().rows.map(row => (
                <tr
                  key={row.id}
                  className={classnames({ selected: row.getIsSelected() })}
                >
                  {row.getVisibleCells().map(cell => (
                    <td key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
              </tbody>
            )}
          </table>
        </div>

        <TablePagination
          component={() => <TablePaginationComponent table={table} />}
          count={table.getFilteredRowModel().rows.length}
          rowsPerPage={table.getState().pagination.pageSize}
          page={table.getState().pagination.pageIndex}
          onPageChange={(_, page) => table.setPageIndex(page)}
        />
      </Card>

      <AssignInstructorDialog
        open={assignDialogOpen}
        expertise={targetExpertiseForAssign}
        instructors={availableInstructors}
        submitting={submitting}
        onClose={handleCloseAssignDialog}
        onAssign={handleAssignInstructors}
        onOpenInstructorsPage={slug => router.push(`/admin/instructors?expertise=${slug}`)}
      />

      <AddExpertiseDrawer
        open={addExpertiseOpen}
        expertiseData={expertises}
        availableInstructors={availableInstructors}
        selectedExpertise={selectedExpertise}
        mode={expertiseFormMode}
        submitting={submitting}
        onCreate={createExpertise}
        onUpdate={updateExpertise}
        handleClose={handleCloseDrawer}
      />
    </>
  )
}

export default ExpertiseTable
