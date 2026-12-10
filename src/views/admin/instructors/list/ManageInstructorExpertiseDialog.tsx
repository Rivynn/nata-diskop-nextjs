'use client'

import { useEffect, useMemo, useState } from 'react'

import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import Divider from '@mui/material/Divider'
import Autocomplete from '@mui/material/Autocomplete'
import TextField from '@mui/material/TextField'
import Alert from '@mui/material/Alert'

import type {
  ExpertiseOptionDTO,
  InstructorCardType
} from '@/hooks/useInstructors'

type Props = {
  open: boolean
  instructor: InstructorCardType | null
  expertiseOptions: ExpertiseOptionDTO[]
  onClose: () => void
  onSave?: (expertiseIds: number[]) => Promise<void> | void
}

const ManageInstructorExpertiseDialog = ({
                                           open,
                                           instructor,
                                           expertiseOptions,
                                           onClose,
                                           onSave
                                         }: Props) => {
  // Menyimpan daftar ID keahlian yang dipilih (null berarti baris baru belum dipilih)
  const [selectedIds, setSelectedIds] = useState<(number | null)[]>([])
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const optionById = useMemo(() => {
    return new Map<number, ExpertiseOptionDTO>(
      expertiseOptions.map(opt => [opt.id, opt])
    )
  }, [expertiseOptions])

  useEffect(() => {
    if (!open) return

    setErrorMsg(null)
    setSaving(false)

    if (!instructor) {
      setSelectedIds([])
      return
    }

    const initialIds = instructor.expertise
      .map(item => Number(item.id))
      .filter(id => Number.isInteger(id) && id > 0)

    setSelectedIds(Array.from(new Set(initialIds)))
  }, [open, instructor])

  const chosenIdSet = useMemo(() => {
    return new Set(
      selectedIds.filter((id): id is number => typeof id === 'number' && id > 0)
    )
  }, [selectedIds])

  const availableOptions = useMemo(() => {
    return expertiseOptions.filter(opt => !chosenIdSet.has(opt.id))
  }, [expertiseOptions, chosenIdSet])

  const handleExpertiseChange = (
    index: number,
    selected: ExpertiseOptionDTO | null
  ) => {
    setErrorMsg(null)
    setSelectedIds(current => {
      const next = [...current]
      if (selected) {
        next[index] = selected.id
      } else {
        next.splice(index, 1)
      }
      return next
    })
  }

  const handleAddExpertise = () => {
    setErrorMsg(null)
    // Tambah baris kosong agar user memilih sendiri lewat Autocomplete
    setSelectedIds(current => [...current, null])
  }

  const handleRemoveExpertise = (index: number) => {
    setErrorMsg(null)
    setSelectedIds(current =>
      current.filter((_, itemIndex) => itemIndex !== index)
    )
  }

  const handleSubmit = async () => {
    if (!instructor) return

    const finalIds = Array.from(
      new Set(
        selectedIds.filter(
          (id): id is number => typeof id === 'number' && id > 0
        )
      )
    )

    if (!onSave) {
      onClose()
      return
    }

    try {
      setSaving(true)
      setErrorMsg(null)
      await onSave(finalIds)
      onClose()
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan keahlian pelatih.'
      )
    } finally {
      setSaving(false)
    }
  }

  const canAddMore =
    selectedIds.filter(id => id === null).length < availableOptions.length

  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : onClose}
      fullWidth
      maxWidth='sm'
      PaperProps={{
        sx: {
          borderRadius: 2,
          overflow: 'hidden'
        }
      }}
    >
      <DialogTitle className='flex items-start justify-between gap-4'>
        <div className='flex flex-col gap-1'>
          <Typography variant='h5' className='font-semibold'>
            Kelola Keahlian
          </Typography>

          {instructor && (
            <Typography variant='body2' color='text.secondary'>
              Atur keahlian yang dimiliki {instructor.name}.
            </Typography>
          )}
        </div>

        <IconButton
          onClick={onClose}
          disabled={saving}
          size='small'
          aria-label='Tutup'
        >
          <i className='tabler-x' />
        </IconButton>
      </DialogTitle>

      <Divider />

      <DialogContent className='flex flex-col gap-5'>
        <div className='rounded-lg bg-primaryLight p-4'>
          <div className='flex items-start gap-3'>
            <div className='flex bs-10 is-10 shrink-0 items-center justify-center rounded-lg bg-primary/10'>
              <i className='tabler-sparkles text-primary text-xl' />
            </div>

            <div className='flex flex-col gap-1'>
              <Typography variant='body2' className='font-medium'>
                Keahlian Pelatih
              </Typography>

              <Typography variant='caption' color='text.secondary'>
                Pilih satu atau beberapa keahlian dari master data yang sesuai
                dengan kompetensi pelatih. Keahlian pertama akan ditandai sebagai
                keahlian utama.
              </Typography>
            </div>
          </div>
        </div>

        {errorMsg && (
          <Alert severity='error' onClose={() => setErrorMsg(null)}>
            {errorMsg}
          </Alert>
        )}

        {expertiseOptions.length === 0 ? (
          <Alert severity='info'>
            Master data keahlian di database masih kosong. Tambahkan keahlian
            terlebih dahulu sebelum mengaitkan ke pelatih.
          </Alert>
        ) : (
          <>
            <div className='flex flex-col gap-3'>
              {selectedIds.map((expertiseId, index) => {
                const currentOption =
                  expertiseId !== null
                    ? (optionById.get(expertiseId) ?? null)
                    : null

                const rowOptions = [
                  ...(currentOption ? [currentOption] : []),
                  ...availableOptions
                ]

                return (
                  <div
                    key={`exp-row-${index}-${expertiseId ?? 'new'}`}
                    className='flex items-start gap-2'
                  >
                    <Autocomplete
                      fullWidth
                      options={rowOptions}
                      value={currentOption}
                      disabled={saving}
                      onChange={(_, value) =>
                        handleExpertiseChange(index, value)
                      }
                      getOptionLabel={option => option.name}
                      isOptionEqualToValue={(option, value) =>
                        option.id === value.id
                      }
                      renderInput={params => (
                        <TextField
                          {...params}
                          label={
                            index === 0
                              ? 'Keahlian Utama (1)'
                              : `Keahlian ${index + 1}`
                          }
                          placeholder='Cari dan pilih keahlian...'
                        />
                      )}
                    />

                    <IconButton
                      color='error'
                      onClick={() => handleRemoveExpertise(index)}
                      disabled={saving}
                      aria-label='Hapus keahlian'
                      className='mt-1'
                    >
                      <i className='tabler-trash' />
                    </IconButton>
                  </div>
                )
              })}
            </div>

            <Button
              variant='tonal'
              color='primary'
              startIcon={<i className='tabler-plus' />}
              onClick={handleAddExpertise}
              disabled={saving || !canAddMore}
            >
              Tambah Keahlian
            </Button>

            {selectedIds.length === 0 && (
              <Typography
                variant='body2'
                color='text.secondary'
                className='text-center py-2'
              >
                Belum ada keahlian yang dipilih. Klik &ldquo;Tambah
                Keahlian&rdquo; untuk menambahkan.
              </Typography>
            )}
          </>
        )}
      </DialogContent>

      <Divider />

      <DialogActions className='px-6 py-4'>
        <Button
          variant='tonal'
          color='secondary'
          onClick={onClose}
          disabled={saving}
        >
          Batal
        </Button>

        <Button
          variant='contained'
          startIcon={<i className='tabler-check' />}
          onClick={() => void handleSubmit()}
          disabled={saving || expertiseOptions.length === 0}
        >
          {saving ? 'Menyimpan...' : 'Simpan Keahlian'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ManageInstructorExpertiseDialog
