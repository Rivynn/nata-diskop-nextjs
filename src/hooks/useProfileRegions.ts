import { useEffect, useRef, useState } from 'react'

import { fetchRegions } from '@/utils/profile'
import type { ProfileData, ProfileErrors, Region } from "@/types/profile"

type UseProfileRegionsParams = {
  formData: ProfileData
  setFormData: React.Dispatch<React.SetStateAction<ProfileData>>
  setErrors: React.Dispatch<React.SetStateAction<ProfileErrors>>
  clearFeedback: () => void
}

export const useProfileRegions = ({
                                    formData,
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

  const initialControllerRef = useRef<AbortController | null>(null)
  const regenciesControllerRef = useRef<AbortController | null>(null)
  const districtsControllerRef = useRef<AbortController | null>(null)
  const villagesControllerRef = useRef<AbortController | null>(null)

  const clearRegionErrors = () => {
    setErrors(prev => ({
      ...prev,
      provinceCode: '',
      regencyCode: '',
      districtCode: '',
      villageCode: '',
      postalCode: ''
    }))
  }

  useEffect(() => {
    const controller = new AbortController()

    initialControllerRef.current = controller

    const loadInitial = async () => {
      try {
        setLoadingProvinces(true)
        const provinceData = await fetchRegions('provinces', controller.signal)

        if (controller.signal.aborted) return
        setProvinces(provinceData)
        setLoadingProvinces(false)

        if (formData.provinceCode) {
          setLoadingRegencies(true)
          const regencyData = await fetchRegions(
            `regencies/${encodeURIComponent(formData.provinceCode)}`,
            controller.signal
          )

          if (controller.signal.aborted) return
          setRegencies(regencyData)
          setLoadingRegencies(false)
        }

        if (formData.regencyCode) {
          setLoadingDistricts(true)
          const districtData = await fetchRegions(
            `districts/${encodeURIComponent(formData.regencyCode)}`,
            controller.signal
          )

          if (controller.signal.aborted) return
          setDistricts(districtData)
          setLoadingDistricts(false)
        }

        if (formData.districtCode) {
          setLoadingVillages(true)
          const villageData = await fetchRegions(
            `villages/${encodeURIComponent(formData.districtCode)}`,
            controller.signal
          )

          if (controller.signal.aborted) return
          setVillages(villageData)
          setLoadingVillages(false)
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        console.error('Failed to load initial region data:', error)

        if (!controller.signal.aborted) {
          setProvinces([])
          setRegencies([])
          setDistricts([])
          setVillages([])
          setLoadingProvinces(false)
          setLoadingRegencies(false)
          setLoadingDistricts(false)
          setLoadingVillages(false)
        }
      }
    }

    loadInitial()

    return () => {
      controller.abort()
      regenciesControllerRef.current?.abort()
      districtsControllerRef.current?.abort()
      villagesControllerRef.current?.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleProvinceChange = async (provinceCode: string) => {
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

    setRegencies([])
    setDistricts([])
    setVillages([])
    regenciesControllerRef.current?.abort()

    if (!provinceCode) {
      setLoadingRegencies(false)
      return
    }

    const controller = new AbortController()

    regenciesControllerRef.current = controller

    try {
      setLoadingRegencies(true)
      const data = await fetchRegions(`regencies/${encodeURIComponent(provinceCode)}`, controller.signal)

      if (!controller.signal.aborted) setRegencies(data)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      console.error('Failed to load regencies:', error)
      if (!controller.signal.aborted) setRegencies([])
    } finally {
      if (!controller.signal.aborted) setLoadingRegencies(false)
    }
  }

  const handleRegencyChange = async (regencyCode: string) => {
    clearFeedback()
    clearRegionErrors()
    setFormData(prev => ({
      ...prev,
      regencyCode,
      districtCode: '',
      villageCode: '',
      postalCode: ''
    }))

    setDistricts([])
    setVillages([])
    districtsControllerRef.current?.abort()

    if (!regencyCode) {
      setLoadingDistricts(false)
      return
    }

    const controller = new AbortController()

    districtsControllerRef.current = controller

    try {
      setLoadingDistricts(true)
      const data = await fetchRegions(`districts/${encodeURIComponent(regencyCode)}`, controller.signal)

      if (!controller.signal.aborted) setDistricts(data)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      console.error('Failed to load districts:', error)
      if (!controller.signal.aborted) setDistricts([])
    } finally {
      if (!controller.signal.aborted) setLoadingDistricts(false)
    }
  }

  const handleDistrictChange = async (districtCode: string) => {
    clearFeedback()
    clearRegionErrors()
    setFormData(prev => ({
      ...prev,
      districtCode,
      villageCode: '',
      postalCode: ''
    }))

    setVillages([])
    villagesControllerRef.current?.abort()

    if (!districtCode) {
      setLoadingVillages(false)
      return
    }

    const controller = new AbortController()

    villagesControllerRef.current = controller

    try {
      setLoadingVillages(true)
      const data = await fetchRegions(`villages/${encodeURIComponent(districtCode)}`, controller.signal)

      if (!controller.signal.aborted) setVillages(data)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      console.error('Failed to load villages:', error)
      if (!controller.signal.aborted) setVillages([])
    } finally {
      if (!controller.signal.aborted) setLoadingVillages(false)
    }
  }

  const handleVillageChange = (villageCode: string) => {
    clearFeedback()
    setErrors(prev => ({ ...prev, villageCode: '' }))
    setFormData(prev => ({ ...prev, villageCode }))
  }

  const resetSubRegions = () => {
    setRegencies([])
    setDistricts([])
    setVillages([])
  }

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
