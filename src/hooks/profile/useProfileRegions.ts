import { useCallback, useEffect, useRef, useState } from 'react'

import { fetchRegions } from '@/utils/profile'
import type { ProfileData, ProfileErrors, Region } from '@/types/profile'

type UseProfileRegionsParams = {
  formData: ProfileData
  isLoadingProfile?: boolean
  setFormData: React.Dispatch<React.SetStateAction<ProfileData>>
  setErrors: React.Dispatch<React.SetStateAction<ProfileErrors>>
  clearFeedback: () => void
}

export const useProfileRegions = ({
                                    formData,
                                    isLoadingProfile = false,
                                    setFormData,
                                    setErrors,
                                    clearFeedback
                                  }: UseProfileRegionsParams) => {
  const [provinces, setProvinces] = useState<Region[]>([])
  const [regencies, setRegencies] = useState<Region[]>([])
  const [districts, setDistricts] = useState<Region[]>([])
  const [villages, setVillages] = useState<Region[]>([])

  const [loadingProvinces, setLoadingProvinces] = useState(false)
  const [loadingRegencies, setLoadingRegencies] = useState(false)
  const [loadingDistricts, setLoadingDistricts] = useState(false)
  const [loadingVillages, setLoadingVillages] = useState(false)

  const regenciesControllerRef = useRef<AbortController | null>(null)
  const districtsControllerRef = useRef<AbortController | null>(null)
  const villagesControllerRef = useRef<AbortController | null>(null)

  const clearRegionErrors = useCallback(() => {
    setErrors(prev => ({
      ...prev,
      provinceCode: '',
      regencyCode: '',
      districtCode: '',
      villageCode: '',
      postalCode: ''
    }))
  }, [setErrors])

  // Load daftar provinsi saat komponen mount
  useEffect(() => {
    const controller = new AbortController()

    const loadProvinces = async () => {
      try {
        setLoadingProvinces(true)
        const data = await fetchRegions('provinces', controller.signal)

        if (!controller.signal.aborted) {
          setProvinces(data)
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        console.error('Failed to load provinces:', error)
        if (!controller.signal.aborted) setProvinces([])
      } finally {
        if (!controller.signal.aborted) setLoadingProvinces(false)
      }
    }

    loadProvinces()

    return () => {
      controller.abort()
      regenciesControllerRef.current?.abort()
      districtsControllerRef.current?.abort()
      villagesControllerRef.current?.abort()
    }
  }, [])

  // Sinkronkan kabupaten/kota ketika provinceCode terisi (termasuk hasil fetch dari backend)
  useEffect(() => {
    if (isLoadingProfile) return

    regenciesControllerRef.current?.abort()

    if (!formData.provinceCode) {
      setRegencies([])
      setLoadingRegencies(false)

      return
    }

    const controller = new AbortController()

    regenciesControllerRef.current = controller

    const loadRegencies = async () => {
      try {
        setLoadingRegencies(true)
        const data = await fetchRegions(
          `regencies/${encodeURIComponent(formData.provinceCode)}`,
          controller.signal
        )

        if (!controller.signal.aborted) setRegencies(data)
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        console.error('Failed to load regencies:', error)
        if (!controller.signal.aborted) setRegencies([])
      } finally {
        if (!controller.signal.aborted) setLoadingRegencies(false)
      }
    }

    loadRegencies()

    return () => {
      controller.abort()
    }
  }, [isLoadingProfile, formData.provinceCode])

  // Sinkronkan kecamatan ketika regencyCode terisi
  useEffect(() => {
    if (isLoadingProfile) return

    districtsControllerRef.current?.abort()

    if (!formData.regencyCode) {
      setDistricts([])
      setLoadingDistricts(false)

      return
    }

    const controller = new AbortController()

    districtsControllerRef.current = controller

    const loadDistricts = async () => {
      try {
        setLoadingDistricts(true)
        const data = await fetchRegions(
          `districts/${encodeURIComponent(formData.regencyCode)}`,
          controller.signal
        )

        if (!controller.signal.aborted) setDistricts(data)
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        console.error('Failed to load districts:', error)
        if (!controller.signal.aborted) setDistricts([])
      } finally {
        if (!controller.signal.aborted) setLoadingDistricts(false)
      }
    }

    loadDistricts()

    return () => {
      controller.abort()
    }
  }, [isLoadingProfile, formData.regencyCode])

  // Sinkronkan kelurahan/desa ketika districtCode terisi
  useEffect(() => {
    if (isLoadingProfile) return

    villagesControllerRef.current?.abort()

    if (!formData.districtCode) {
      setVillages([])
      setLoadingVillages(false)

      return
    }

    const controller = new AbortController()

    villagesControllerRef.current = controller

    const loadVillages = async () => {
      try {
        setLoadingVillages(true)
        const data = await fetchRegions(
          `villages/${encodeURIComponent(formData.districtCode)}`,
          controller.signal
        )

        if (!controller.signal.aborted) setVillages(data)
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        console.error('Failed to load villages:', error)
        if (!controller.signal.aborted) setVillages([])
      } finally {
        if (!controller.signal.aborted) setLoadingVillages(false)
      }
    }

    loadVillages()

    return () => {
      controller.abort()
    }
  }, [isLoadingProfile, formData.districtCode])

  const handleProvinceChange = (provinceCode: string) => {
    clearFeedback()
    clearRegionErrors()
    setFormData(prev => ({
      ...prev,
      provinceCode,
      regencyCode: '',
      districtCode: '',
      villageCode: '',
      postalCode: ''
    }))
  }

  const handleRegencyChange = (regencyCode: string) => {
    clearFeedback()
    clearRegionErrors()
    setFormData(prev => ({
      ...prev,
      regencyCode,
      districtCode: '',
      villageCode: '',
      postalCode: ''
    }))
  }

  const handleDistrictChange = (districtCode: string) => {
    clearFeedback()
    clearRegionErrors()
    setFormData(prev => ({
      ...prev,
      districtCode,
      villageCode: '',
      postalCode: ''
    }))
  }

  const handleVillageChange = (villageCode: string) => {
    clearFeedback()
    setErrors(prev => ({ ...prev, villageCode: '' }))
    setFormData(prev => ({ ...prev, villageCode }))
  }

  const resetSubRegions = useCallback(() => {
    setRegencies([])
    setDistricts([])
    setVillages([])
  }, [])

  const selectedProvince = provinces.find(item => item.code === formData.provinceCode)
  const selectedRegency = regencies.find(item => item.code === formData.regencyCode)
  const selectedDistrict = districts.find(item => item.code === formData.districtCode)
  const selectedVillage = villages.find(item => item.code === formData.villageCode)

  return {
    provinces,
    regencies,
    districts,
    villages,
    loadingProvinces,
    loadingRegencies,
    loadingDistricts,
    loadingVillages,
    selectedProvince,
    selectedRegency,
    selectedDistrict,
    selectedVillage,
    handleProvinceChange,
    handleRegencyChange,
    handleDistrictChange,
    handleVillageChange,
    resetSubRegions
  }
}
