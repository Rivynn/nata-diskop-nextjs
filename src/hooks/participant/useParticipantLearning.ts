'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import type { ParticipantLearningWorkspaceDTO } from '@/services/participant/participantLearning.service'

export function useParticipantLearning(
  trainingId: string,
  initialData: ParticipantLearningWorkspaceDTO | null = null
) {
  const [workspace, setWorkspace] = useState<ParticipantLearningWorkspaceDTO | null>(initialData)
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null)
  const [loading, setLoading] = useState<boolean>(!initialData)
  const [error, setError] = useState<string | null>(null)

  const pickDefaultSessionId = useCallback((data: ParticipantLearningWorkspaceDTO | null) => {
    if (!data?.sessions?.length) return null
    const ongoing = data.sessions.find(s => s.status === 'ONGOING')
    if (ongoing) return ongoing.id
    const upcoming = data.sessions.find(s => s.status === 'SCHEDULED')
    if (upcoming) return upcoming.id
    return data.sessions[data.sessions.length - 1].id
  }, [])

  const fetchWorkspace = useCallback(async () => {
    if (!trainingId) return

    setLoading(true)
    setError(null)

    try {
      const res = await fetch(
        `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning`,
        {
          cache: 'no-store',
          credentials: 'include'
        }
      )

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memuat ruang belajar.')
      }

      const nextData: ParticipantLearningWorkspaceDTO | null = json.data ?? null
      setWorkspace(nextData)
      setSelectedSessionId(prev => {
        if (prev && nextData?.sessions.some(s => s.id === prev)) return prev
        return pickDefaultSessionId(nextData)
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat ruang belajar.')
    } finally {
      setLoading(false)
    }
  }, [pickDefaultSessionId, trainingId])

  useEffect(() => {
    if (initialData) {
      setSelectedSessionId(prev => prev ?? pickDefaultSessionId(initialData))
    } else if (trainingId) {
      void fetchWorkspace()
    }
  }, [fetchWorkspace, initialData, pickDefaultSessionId, trainingId])

  const activeSession = useMemo(() => {
    if (!workspace?.sessions?.length) return null
    return workspace.sessions.find(s => s.id === selectedSessionId) ?? workspace.sessions[0]
  }, [selectedSessionId, workspace])

  return {
    workspace,
    sessions: workspace?.sessions ?? [],
    instructors: workspace?.instructors ?? [],
    activeSession,
    selectedSessionId: activeSession?.id ?? null,
    setSelectedSessionId,
    loading,
    error,
    refetch: fetchWorkspace
  }
}
