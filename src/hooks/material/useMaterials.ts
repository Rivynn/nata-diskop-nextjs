'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import type {
  MaterialTopic,
  TrainingProgram
} from '@/types/apps/materialTypes'

export function useMaterials(initialData?: TrainingProgram[] | null) {
  const isMountedRef = useRef(false)
  const [programs, setPrograms] = useState<TrainingProgram[]>(
    initialData ?? []
  )
  const [loading, setLoading] = useState(!initialData)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const refetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/materials', {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store'
      })
      const json = await res.json().catch(() => null)

      if (!res.ok || json?.success === false) {
        throw new Error(
          json?.message || 'Gagal memuat data jadwal dan materi pelatihan.'
        )
      }

      const list = Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json?.items)
          ? json.items
          : []

      if (isMountedRef.current) {
        setPrograms(list)
      }
    } catch (err) {
      if (isMountedRef.current) {
        setError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat data jadwal dan materi pelatihan.'
        )
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    if (initialData !== undefined && initialData !== null) {
      setPrograms(initialData)
      return
    }

    void refetch()
  }, [initialData, refetch])

  const saveTopic = useCallback(
    async (
      trainingId: string,
      sessionId: string,
      updatedTopic: MaterialTopic
    ) => {
      const res = await fetch(
        `/api/admin/materials/topics/${encodeURIComponent(updatedTopic.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            topic: updatedTopic.topic,
            instructorName: updatedTopic.instructorName,
            startTime: updatedTopic.startTime,
            endTime: updatedTopic.endTime,
            description: updatedTopic.description ?? null
          })
        }
      )

      const json = await res.json().catch(() => null)
      if (!res.ok || json?.success === false) {
        throw new Error(json?.message || 'Gagal menyimpan perubahan rundown.')
      }

      const now = new Date().toISOString()

      setPrograms(prev =>
        prev.map(program => {
          if (program.id !== trainingId) return program

          const nextSessions = program.sessions.map(session => {
            if (session.id !== sessionId) return session
            return {
              ...session,
              topics: session.topics.map(t =>
                t.id === updatedTopic.id ? { ...updatedTopic } : t
              )
            }
          })

          return {
            ...program,
            sessions: nextSessions,
            updatedAt: now
          }
        })
      )
    },
    []
  )

  const deleteTopic = useCallback(
    async (trainingId: string, sessionId: string, topicId: string) => {
      const res = await fetch(
        `/api/admin/materials/topics/${encodeURIComponent(topicId)}`,
        {
          method: 'DELETE',
          credentials: 'include'
        }
      )

      const json = await res.json().catch(() => null)
      if (!res.ok || json?.success === false) {
        throw new Error(json?.message || 'Gagal menghapus topik rundown.')
      }

      const now = new Date().toISOString()

      setPrograms(prev =>
        prev.map(program => {
          if (program.id !== trainingId) return program

          const nextSessions = program.sessions.map(session => {
            if (session.id !== sessionId) return session
            return {
              ...session,
              topics: session.topics.filter(t => t.id !== topicId)
            }
          })

          const nextTotalTopics = nextSessions.reduce(
            (acc, s) => acc + (s.topics?.length ?? 0),
            0
          )

          return {
            ...program,
            sessions: nextSessions,
            totalTopics: nextTotalTopics,
            updatedAt: now
          }
        })
      )
    },
    []
  )

  return {
    programs,
    setPrograms,
    loading,
    error,
    setError,
    refetch,
    saveTopic,
    deleteTopic
  }
}
