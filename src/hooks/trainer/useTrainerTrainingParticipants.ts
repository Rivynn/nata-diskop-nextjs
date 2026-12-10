'use client'

import { useCallback, useEffect, useState } from 'react'
import type { ParticipantAttendanceStatus } from '@/generated/prisma/client'
import type { TrainerTrainingParticipantsPayload } from '@/services/trainer/training-participants.service'

export type UpdateParticipantPayload = {
  attendanceStatus?: ParticipantAttendanceStatus
  taskScore?: number | null
  examScore?: number | null
  practiceScore?: number | null
  feedback?: string | null
}

const EMPTY_SUMMARY: TrainerTrainingParticipantsPayload['summary'] = {
  totalParticipants: 0,
  attendedOrCompleted: 0,
  passedCount: 0,
  issuedCertificatesCount: 0
}

export function useTrainerTrainingParticipants(trainingId: string) {
  const [data, setData] = useState<TrainerTrainingParticipantsPayload | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [mutating, setMutating] = useState<boolean>(false)

  const fetchParticipants = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!trainingId) return
      const isSilent = Boolean(options?.silent)

      try {
        if (!isSilent) {
          setLoading(true)
        }
        setError(null)

        const res = await fetch(`/api/trainer/trainings/${trainingId}/participants`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store'
        })

        const json = await res.json()
        if (!res.ok || !json?.success) {
          throw new Error(json?.message || 'Gagal memuat daftar peserta pelatihan.')
        }

        setData(json.data as TrainerTrainingParticipantsPayload)
      } catch (err) {
        if (!isSilent) {
          setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat peserta.')
        }
      } finally {
        if (!isSilent) {
          setLoading(false)
        }
      }
    },
    [trainingId]
  )

  useEffect(() => {
    fetchParticipants()
  }, [fetchParticipants])

  const updateParticipant = useCallback(
    async (
      participantId: string,
      payload: UpdateParticipantPayload
    ): Promise<{ ok: boolean; message: string }> => {
      try {
        setMutating(true)

        const res = await fetch(
          `/api/trainer/trainings/${trainingId}/participants/${participantId}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          }
        )

        const json = await res.json()
        if (!res.ok || !json?.success) {
          return {
            ok: false,
            message: json?.message || 'Gagal memperbarui data peserta.'
          }
        }

        await fetchParticipants({ silent: true })
        return { ok: true, message: json?.message || 'Data peserta berhasil diperbarui.' }
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Gagal memperbarui data peserta.'
        }
      } finally {
        setMutating(false)
      }
    },
    [trainingId, fetchParticipants]
  )

  const bulkUpdateParticipants = useCallback(
    async (
      participantIds: string[],
      payload: UpdateParticipantPayload
    ): Promise<{ ok: boolean; message: string; updatedCount?: number }> => {
      if (!participantIds.length) {
        return { ok: false, message: 'Pilih minimal satu peserta terlebih dahulu.' }
      }

      try {
        setMutating(true)

        const res = await fetch(`/api/trainer/trainings/${trainingId}/participants`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            participantIds,
            ...payload
          })
        })

        const json = await res.json()
        if (!res.ok || !json?.success) {
          return {
            ok: false,
            message: json?.message || 'Gagal memperbarui peserta secara massal.'
          }
        }

        await fetchParticipants({ silent: true })
        return {
          ok: true,
          message: json?.message || 'Status peserta massal berhasil diperbarui.',
          updatedCount: json?.data?.updatedCount ?? participantIds.length
        }
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Gagal memperbarui peserta massal.'
        }
      } finally {
        setMutating(false)
      }
    },
    [trainingId, fetchParticipants]
  )

  return {
    data,
    training: data?.training ?? null,
    summary: data?.summary ?? EMPTY_SUMMARY,
    participants: data?.participants ?? [],
    loading,
    mutating,
    error,
    refetch: () => fetchParticipants({ silent: false }),
    updateParticipant,
    bulkUpdateParticipants
  }
}
