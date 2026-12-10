'use client'

import { useCallback, useState } from 'react'
import Swal, { type SweetAlertOptions } from 'sweetalert2'

import type { TrainingRecord } from '@/types/admin/trainingTypes'
import {
  trainingDetailActionsService,
  type CertificateSettingsPayload,
  type ManualParticipantPayload,
  type PartnerSettingsPayload,
  type SessionMaterialItem
} from '@/services/training-details-action.service'

export type DetailActionModalType =
  | 'participant'
  | 'advantages'
  | 'instructors'
  | 'materials'
  | 'certificate'
  | 'partner'
  | null

type UseTrainingDetailActionsOptions = {
  trainingId: string
  data: TrainingRecord
  onSuccess?: () => Promise<void> | void
}

const swalFire = (opts: SweetAlertOptions) =>
  Swal.fire({
    confirmButtonText: 'OK',
    cancelButtonText: 'Batal',
    ...opts
  })

export const useTrainingDetailActions = ({
                                           trainingId,
                                           data,
                                           onSuccess
                                         }: UseTrainingDetailActionsOptions) => {
  const [activeAction, setActiveAction] = useState<DetailActionModalType>(null)
  const [saving, setSaving] = useState(false)

  const openActionModal = useCallback((action: DetailActionModalType) => {
    setActiveAction(action)
  }, [])

  const closeActionModal = useCallback(() => {
    if (saving) return
    setActiveAction(null)
  }, [saving])

  const notifySuccess = useCallback(async (title: string, text?: string) => {
    await swalFire({
      icon: 'success',
      title,
      text,
      timer: 1800,
      showConfirmButton: false
    })
    await onSuccess?.()
  }, [onSuccess])

  const notifyError = useCallback(async (title: string, err: unknown) => {
    const message =
      err instanceof Error ? err.message : 'Terjadi kesalahan pada sistem.'
    await swalFire({
      icon: 'error',
      title,
      text: message
    })
  }, [])

  const handleAddParticipant = useCallback(
    async (payload: ManualParticipantPayload) => {
      setSaving(true)
      try {
        await trainingDetailActionsService.addManualParticipant(
          trainingId,
          payload
        )
        setActiveAction(null)
        await notifySuccess(
          'Peserta Ditambahkan',
          `${payload.fullName || 'Peserta'} berhasil ditambahkan ke pelatihan.`
        )
      } catch (err) {
        await notifyError('Gagal Menambah Peserta', err)
      } finally {
        setSaving(false)
      }
    },
    [trainingId, notifySuccess, notifyError]
  )

  const handleSaveOutcomes = useCallback(
    async (outcomes: string[]) => {
      setSaving(true)
      try {
        await trainingDetailActionsService.updateOutcomes(trainingId, outcomes)
        setActiveAction(null)
        await notifySuccess(
          'Keunggulan Diperbarui',
          'Daftar keunggulan pelatihan berhasil disimpan.'
        )
      } catch (err) {
        await notifyError('Gagal Menyimpan Keunggulan', err)
      } finally {
        setSaving(false)
      }
    },
    [trainingId, notifySuccess, notifyError]
  )

  const handleSaveInstructors = useCallback(
    async (speakerIds: string[]) => {
      setSaving(true)
      try {
        await trainingDetailActionsService.updateInstructors(
          trainingId,
          speakerIds
        )
        setActiveAction(null)
        await notifySuccess(
          'Instruktur Diperbarui',
          'Daftar instruktur pelatihan berhasil disimpan.'
        )
      } catch (err) {
        await notifyError('Gagal Menyimpan Instruktur', err)
      } finally {
        setSaving(false)
      }
    },
    [trainingId, notifySuccess, notifyError]
  )

  const handleSaveMaterials = useCallback(
    async (materials: SessionMaterialItem[]) => {
      setSaving(true)
      try {
        await trainingDetailActionsService.updateMaterials(
          trainingId,
          materials
        )
        setActiveAction(null)
        await notifySuccess(
          'Materi Diperbarui',
          'Rincian materi pelatihan berhasil disimpan.'
        )
      } catch (err) {
        await notifyError('Gagal Menyimpan Materi', err)
      } finally {
        setSaving(false)
      }
    },
    [trainingId, notifySuccess, notifyError]
  )

  const handleSaveCertificate = useCallback(
    async (certificate: CertificateSettingsPayload) => {
      setSaving(true)
      try {
        await trainingDetailActionsService.updateCertificate(
          trainingId,
          certificate
        )
        setActiveAction(null)
        await notifySuccess(
          'Sertifikat Diperbarui',
          'Pengaturan sertifikat pelatihan berhasil disimpan.'
        )
      } catch (err) {
        await notifyError('Gagal Menyimpan Sertifikat', err)
      } finally {
        setSaving(false)
      }
    },
    [trainingId, notifySuccess, notifyError]
  )

  const handleSavePartner = useCallback(
    async (partner: PartnerSettingsPayload) => {
      setSaving(true)
      try {
        await trainingDetailActionsService.updatePartner(trainingId, partner)
        setActiveAction(null)
        await notifySuccess(
          'Mitra Diperbarui',
          'Informasi mitra kerja sama berhasil disimpan.'
        )
      } catch (err) {
        await notifyError('Gagal Menyimpan Mitra', err)
      } finally {
        setSaving(false)
      }
    },
    [trainingId, notifySuccess, notifyError]
  )

  const confirmAndTogglePublish = useCallback(
    async (
      nextPublished: boolean,
      onConfirm: (nextPublished: boolean) => Promise<void> | void
    ) => {
      const result = await swalFire({
        icon: 'question',
        title: nextPublished
          ? 'Publikasikan Pelatihan?'
          : 'Ubah Menjadi Draft?',
        text: nextPublished
          ? `Pelatihan "${data.title}" akan tampil kepada publik.`
          : `Pelatihan "${data.title}" akan disembunyikan dari publik.`,
        showCancelButton: true,
        confirmButtonText: nextPublished ? 'Ya, Publikasikan' : 'Ya, Jadi Draft'
      })

      if (!result.isConfirmed) return

      try {
        await onConfirm(nextPublished)
        await swalFire({
          icon: 'success',
          title: nextPublished ? 'Dipublikasikan' : 'Disimpan sebagai Draft',
          timer: 1500,
          showConfirmButton: false
        })
      } catch (err) {
        await notifyError('Gagal Mengubah Status Publikasi', err)
        throw err
      }
    },
    [data.title, notifyError]
  )

  const confirmAndToggleRegistration = useCallback(
    async (
      nextOpen: boolean,
      onConfirm: (nextOpen: boolean) => Promise<void> | void
    ) => {
      const result = await swalFire({
        icon: 'question',
        title: nextOpen ? 'Buka Pendaftaran?' : 'Tutup Pendaftaran?',
        text: nextOpen
          ? `Pendaftaran untuk "${data.title}" akan dibuka.`
          : `Pendaftaran untuk "${data.title}" akan ditutup.`,
        showCancelButton: true,
        confirmButtonText: nextOpen ? 'Ya, Buka' : 'Ya, Tutup'
      })

      if (!result.isConfirmed) return

      try {
        await onConfirm(nextOpen)
        await swalFire({
          icon: 'success',
          title: nextOpen ? 'Pendaftaran Dibuka' : 'Pendaftaran Ditutup',
          timer: 1500,
          showConfirmButton: false
        })
      } catch (err) {
        await notifyError('Gagal Mengubah Status Pendaftaran', err)
        throw err
      }
    },
    [data.title, notifyError]
  )

  return {
    activeAction,
    saving,
    openActionModal,
    closeActionModal,
    handleAddParticipant,
    handleSaveOutcomes,
    handleSaveInstructors,
    handleSaveMaterials,
    handleSaveCertificate,
    handleSavePartner,
    confirmAndTogglePublish,
    confirmAndToggleRegistration
  }
}
