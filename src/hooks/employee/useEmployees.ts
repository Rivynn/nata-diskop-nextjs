'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import type { EmployeeListItemDTO } from '@/services/employee.service'

export type UseEmployeesReturn = {
  employees: EmployeeListItemDTO[]
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
}

export function useEmployees(
  initialData?: EmployeeListItemDTO[] | null
): UseEmployeesReturn {
  const [employees, setEmployees] = useState<EmployeeListItemDTO[]>(
    initialData ?? []
  )
  const [loading, setLoading] = useState<boolean>(
    !(initialData && initialData.length > 0)
  )
  const [error, setError] = useState<string | null>(null)

  const isMountedRef = useRef(false)
  const abortControllerRef = useRef<AbortController | null>(null)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      abortControllerRef.current?.abort()
    }
  }, [])

  const fetchEmployees = useCallback(async () => {
    abortControllerRef.current?.abort()
    const controller = new AbortController()
    abortControllerRef.current = controller

    if (isMountedRef.current) {
      setLoading(true)
      setError(null)
    }

    try {
      const res = await fetch('/api/admin/employees', {
        method: 'GET',
        cache: 'no-store',
        credentials: 'include',
        signal: controller.signal
      })

      const json = await res.json().catch(() => null)
      if (!isMountedRef.current || controller.signal.aborted) return

      if (!res.ok || !json?.success) {
        throw new Error(
          json?.message || `Gagal memuat data pegawai (HTTP ${res.status}).`
        )
      }

      setEmployees(Array.isArray(json.data) ? json.data : [])
    } catch (err) {
      if (!isMountedRef.current || controller.signal.aborted) return
      if (err instanceof DOMException && err.name === 'AbortError') return

      setError(
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan saat memuat data pegawai.'
      )
    } finally {
      if (isMountedRef.current && !controller.signal.aborted) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    void fetchEmployees()
  }, [fetchEmployees])

  return {
    employees,
    loading,
    error,
    refetch: fetchEmployees
  }
}
