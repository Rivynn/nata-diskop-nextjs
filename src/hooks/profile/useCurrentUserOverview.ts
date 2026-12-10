import { useCallback, useEffect, useState } from 'react'

export type UserOverviewData = {
  id: string
  fullName: string
  username: string
  email: string
  avatarUrl: string | null
  phoneNumber: string | null
  phoneDisplay: string
  roleLabel: string
  isActive: boolean
  verified: boolean
  location: string
  joinedAt: string
  personal: {
    fullName: string
    nik?: string | null
    nikMasked: string
    birthPlace: string
    birthDateFormatted: string
    genderLabel: string
  }
  domicile: {
    provinceName: string
    regencyName: string
    districtName: string
    villageName: string
    postalCode: string
    address: string
  }
  education: {
    education: string
    institution: string
    graduationYear: string
  }
  employment: {
    status: string
    institution: string
    position: string
  }
}

type OverviewResponse = {
  success?: boolean
  data?: UserOverviewData
}

export const useCurrentUserOverview = (apiUrl = '/api/account/profile/overview') => {
  const [data, setData] = useState<UserOverviewData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const fetchOverview = useCallback(async () => {
    try {
      const res = await fetch(apiUrl, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      })

      const contentType = res.headers.get('content-type') || ''

      if (!contentType.includes('application/json')) return

      const json = (await res.json()) as OverviewResponse

      if (res.ok && json.success && json.data) {
        setData(json.data)
      }
    } catch (error) {
      console.error('Failed to fetch user overview:', error)
    } finally {
      setIsLoading(false)
    }
  }, [apiUrl])

  useEffect(() => {
    fetchOverview()

    const handleSync = () => {
      fetchOverview()
    }

    window.addEventListener('focus', handleSync)
    window.addEventListener('profile:updated', handleSync)

    return () => {
      window.removeEventListener('focus', handleSync)
      window.removeEventListener('profile:updated', handleSync)
    }
  }, [fetchOverview])

  return {
    overview: data,
    isLoading,
    refetch: fetchOverview
  }
}
