'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { useRouter } from 'next/navigation'
import Swal from 'sweetalert2'

export type EmployeeFormMode = 'create' | 'edit'

export type EmployeeDocumentType =
  | 'KTP'
  | 'SK_PENGANGKATAN'
  | 'KONTRAK_KERJA'
  | 'IJAZAH'
  | 'SERTIFIKAT'
  | 'ADDITIONAL'

export type ExistingEmployeeDocument = {
  id: string
  publicId?: string
  documentType: EmployeeDocumentType
  title: string
  description?: string | null
  fileUrl: string
  fileName: string
  fileSize: number
  mimeType: string
  status: 'NEW' | 'VERIFIED' | 'REJECTED'
}

export type EmployeeFormValues = {
  // Meta / IDs
  userId: string

  // Account
  username: string
  email: string
  password: string
  passwordConfirmation: string
  avatarUrl: string
  avatarDataUrl: string
  initialAvatarUrl: string

  // Personal
  fullName: string
  employeeCode: string
  nik: string
  birthPlace: string
  birthDate: Date | null
  gender: string

  // Contact
  phone: string
  address: string

  // Region
  province: string
  regency: string
  district: string
  village: string
  postalCode: string

  // Education
  education: string
  institution: string
  major: string
  graduationYear: string

  // Keterikatan & Unit Kerja
  department: string
  workUnit: string
  rank: string
  grade: string
  employmentStatus: string
  isActive: boolean
  notes: string

  // Assignment
  employeeType: string
  position: string
  nip: string

  // Assignment period
  startDate: Date | null
  endDate: Date | null
  autoDeactivate: boolean

  // Internship / Contract specific
  originInstitution: string
  originType: string
  supervisorName: string
  supervisorPhone: string
}

export type AttachmentKey =
  | 'ktp'
  | 'appointment'
  | 'contract'
  | 'assignment'
  | 'internship_letter'
  | 'acceptance_letter'
  | 'education'

export type AttachmentFile = {
  key: AttachmentKey | 'additional'
  documentType?: EmployeeDocumentType
  title?: string
  description?: string
  name: string
  size: number
  type: string
  file: File
}

export type FormErrors = Partial<Record<keyof EmployeeFormValues, string>>

type UseEmployeeFormOptions = {
  mode: EmployeeFormMode
  employeeId?: string
}

const DEFAULT_AVATAR = '/images/avatars/default.png'

const ATTACHMENT_KEY_TO_DOC_TYPE: Record<AttachmentKey, EmployeeDocumentType> = {
  ktp: 'KTP',
  appointment: 'SK_PENGANGKATAN',
  contract: 'KONTRAK_KERJA',
  assignment: 'SK_PENGANGKATAN',
  internship_letter: 'SERTIFIKAT',
  acceptance_letter: 'SERTIFIKAT',
  education: 'IJAZAH'
}

const DEFAULT_FORM_VALUES: EmployeeFormValues = {
  userId: '',
  username: '',
  email: '',
  password: '',
  passwordConfirmation: '',
  avatarUrl: DEFAULT_AVATAR,
  avatarDataUrl: '',
  initialAvatarUrl: DEFAULT_AVATAR,
  fullName: '',
  employeeCode: '',
  nik: '',
  birthPlace: '',
  birthDate: null,
  gender: '',
  phone: '',
  address: '',
  province: '',
  regency: '',
  district: '',
  village: '',
  postalCode: '',
  education: '',
  institution: '',
  major: '',
  graduationYear: '',
  department: '',
  workUnit: '',
  rank: '',
  grade: '',
  employmentStatus: 'ACTIVE',
  isActive: true,
  notes: '',
  employeeType: 'INTERNAL',
  position: '',
  nip: '',
  startDate: null,
  endDate: null,
  autoDeactivate: false,
  originInstitution: '',
  originType: '',
  supervisorName: '',
  supervisorPhone: ''
}

export function useEmployeeForm({ mode, employeeId }: UseEmployeeFormOptions) {
  const router = useRouter()
  const isEdit = mode === 'edit'
  const isMountedRef = useRef(false)
  const abortRef = useRef<AbortController | null>(null)

  const [values, setValues] = useState<EmployeeFormValues>(DEFAULT_FORM_VALUES)
  const [errors, setErrors] = useState<FormErrors>({})
  const [attachments, setAttachments] = useState<
    Partial<Record<AttachmentKey, AttachmentFile>>
  >({})
  const [additionalFiles, setAdditionalFiles] = useState<AttachmentFile[]>([])
  const [existingDocuments, setExistingDocuments] = useState<
    ExistingEmployeeDocument[]
  >([])
  const [removedDocumentIds, setRemovedDocumentIds] = useState<string[]>([])
  const [loadingInitial, setLoadingInitial] = useState(isEdit)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      abortRef.current?.abort()
    }
  }, [])

  // Muat data pegawai saat mode === 'edit'
  useEffect(() => {
    if (!isEdit || !employeeId) {
      setLoadingInitial(false)
      return
    }

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    const loadEmployee = async () => {
      setLoadingInitial(true)
      try {
        const res = await fetch(
          `/api/admin/employees/${encodeURIComponent(employeeId)}`,
          {
            method: 'GET',
            cache: 'no-store',
            credentials: 'include',
            signal: controller.signal
          }
        )
        const json = await res.json().catch(() => null)
        if (!res.ok || json?.success === false) {
          throw new Error(json?.message || 'Gagal memuat data pegawai.')
        }

        if (!isMountedRef.current || controller.signal.aborted) return

        const item = json?.data ?? json ?? {}
        const rawStart =
          item.startDate ?? item.employmentStartDate ?? item.hireDate
        const rawEnd = item.endDate ?? item.employmentEndDate
        const loadedAvatar =
          item.avatar ?? item.avatarUrl ?? item.profile?.avatarUrl ?? DEFAULT_AVATAR

        setValues({
          userId: item.userId ?? item.user?.id ?? '',
          username: item.username ?? item.user?.username ?? '',
          email: item.email ?? item.user?.email ?? '',
          password: '',
          passwordConfirmation: '',
          avatarUrl: loadedAvatar || DEFAULT_AVATAR,
          avatarDataUrl: '',
          initialAvatarUrl: loadedAvatar || DEFAULT_AVATAR,
          fullName: item.fullName ?? item.name ?? '',
          employeeCode: item.employeeCode ?? '',
          nik: item.nik ?? item.profile?.nik ?? '',
          birthPlace: item.birthPlace ?? item.profile?.birthPlace ?? '',
          birthDate:
            item.birthDate ?? item.profile?.birthDate
              ? new Date(item.birthDate ?? item.profile?.birthDate)
              : null,
          gender: (item.gender ?? item.profile?.gender ?? '').toUpperCase(),
          phone: item.phone ?? item.profile?.phone ?? '',
          address: item.address ?? item.profile?.address ?? '',
          province:
            item.province ?? item.provinceCode ?? item.profile?.provinceCode ?? '',
          regency:
            item.regency ?? item.regencyCode ?? item.profile?.regencyCode ?? '',
          district:
            item.district ?? item.districtCode ?? item.profile?.districtCode ?? '',
          village:
            item.village ?? item.villageCode ?? item.profile?.villageCode ?? '',
          postalCode: item.postalCode ?? item.profile?.postalCode ?? '',
          education: (item.education ?? '').toUpperCase(),
          institution: item.institution ?? '',
          major: item.major ?? '',
          graduationYear: item.graduationYear ? String(item.graduationYear) : '',
          department: item.department ?? '',
          workUnit: item.workUnit ?? '',
          rank: item.rank ?? '',
          grade: item.grade ?? '',
          employmentStatus: (item.employmentStatus ?? 'ACTIVE').toUpperCase(),
          isActive: typeof item.isActive === 'boolean' ? item.isActive : true,
          notes: item.notes ?? '',
          employeeType: (item.employeeType ?? 'INTERNAL').toUpperCase(),
          position: item.position ?? '',
          nip: item.nip ?? item.user?.nip ?? '',
          startDate: rawStart ? new Date(rawStart) : null,
          endDate: rawEnd ? new Date(rawEnd) : null,
          autoDeactivate: Boolean(item.autoDeactivate),
          originInstitution: item.originInstitution ?? '',
          originType: item.originType ?? '',
          supervisorName: item.supervisorName ?? '',
          supervisorPhone: item.supervisorPhone ?? ''
        })

        setExistingDocuments(
          Array.isArray(item.documents) ? item.documents : []
        )
        setRemovedDocumentIds([])
      } catch (err) {
        if (!isMountedRef.current || controller.signal.aborted) return
        if (err instanceof DOMException && err.name === 'AbortError') return

        await Swal.fire({
          title: 'Gagal Memuat Data',
          text: err instanceof Error ? err.message : 'Terjadi kesalahan.',
          icon: 'error'
        })
      } finally {
        if (isMountedRef.current && !controller.signal.aborted) {
          setLoadingInitial(false)
        }
      }
    }

    void loadEmployee()
  }, [isEdit, employeeId])

  const updateField = useCallback(
    <K extends keyof EmployeeFormValues>(
      field: K,
      value: EmployeeFormValues[K]
    ) => {
      setValues(prev => ({ ...prev, [field]: value }))
      setErrors(prev => (prev[field] ? { ...prev, [field]: undefined } : prev))
    },
    []
  )

  const clearError = useCallback((field: keyof EmployeeFormValues) => {
    setErrors(prev => (prev[field] ? { ...prev, [field]: undefined } : prev))
  }, [])

  const setFieldError = useCallback(
    (field: keyof EmployeeFormValues, message: string) => {
      setErrors(prev => ({ ...prev, [field]: message }))
    },
    []
  )

  const checkUsername = useCallback(
    async (
      usernameToCheck: string,
      excludeId?: string
    ): Promise<{ available: boolean; message?: string }> => {
      const params = new URLSearchParams({
        username: usernameToCheck.trim(),
        ...(excludeId ? { excludeUserId: String(excludeId) } : {})
      })

      const res = await fetch(
        `/api/admin/employees/check-username?${params.toString()}`,
        {
          method: 'GET',
          cache: 'no-store',
          credentials: 'include'
        }
      )

      const data = await res.json().catch(() => null)
      if (!res.ok) {
        return {
          available: false,
          message: data?.message || 'Gagal memeriksa ketersediaan username.'
        }
      }

      return {
        available: Boolean(data?.available),
        message: data?.message
      }
    },
    []
  )

  const removeExistingDocument = useCallback((documentId: string) => {
    setExistingDocuments(prev => prev.filter(doc => doc.id !== documentId))
    setRemovedDocumentIds(prev =>
      prev.includes(documentId) ? prev : [...prev, documentId]
    )
  }, [])

  const validateField = useCallback(
    (
      field: keyof EmployeeFormValues,
      value: EmployeeFormValues[keyof EmployeeFormValues]
    ) => {
      let message = ''
      const empType = values.employeeType.toUpperCase()

      if (field === 'fullName') {
        const v = String(value ?? '').trim()
        if (!v) message = 'Nama lengkap wajib diisi.'
        else if (v.length < 3) message = 'Nama lengkap minimal 3 karakter.'
      } else if (field === 'nik' && value) {
        if (!/^\d{16}$/.test(String(value))) {
          message = 'NIK harus terdiri dari 16 digit.'
        }
      } else if (field === 'nip' && value) {
        if (!/^\d{18}$/.test(String(value))) {
          message = 'NIP harus terdiri dari 18 digit.'
        }
      } else if (field === 'graduationYear' && value) {
        const year = Number(value)
        const currentYear = new Date().getFullYear()
        if (
          !/^\d{4}$/.test(String(value)) ||
          year < 1950 ||
          year > currentYear
        ) {
          message = `Tahun harus berada antara 1950 dan ${currentYear}.`
        }
      } else if (field === 'position' && value) {
        if (String(value).trim().length < 2) {
          message = 'Posisi atau jabatan minimal 2 karakter.'
        }
      } else if (field === 'startDate' && !value) {
        message = 'Tanggal mulai wajib diisi.'
      } else if (field === 'endDate') {
        if ((empType === 'CONTRACT' || empType === 'INTERNSHIP') && !value) {
          message = 'Tanggal berakhir wajib diisi.'
        } else if (
          value &&
          values.startDate &&
          (value as Date) < values.startDate
        ) {
          message = 'Tanggal berakhir tidak boleh sebelum tanggal mulai.'
        }
      }

      setErrors(prev => ({ ...prev, [field]: message || undefined }))
    },
    [values.employeeType, values.startDate]
  )

  const submitForm = useCallback(async () => {
    const empType = values.employeeType.toUpperCase()

    const nameErr = !values.fullName.trim()
      ? 'Nama lengkap wajib diisi.'
      : values.fullName.trim().length < 3
        ? 'Nama lengkap minimal 3 karakter.'
        : ''

    const startErr = !values.startDate ? 'Tanggal mulai wajib diisi.' : ''

    const endErr =
      (empType === 'CONTRACT' || empType === 'INTERNSHIP') && !values.endDate
        ? 'Tanggal berakhir wajib diisi.'
        : values.endDate && values.startDate && values.endDate < values.startDate
          ? 'Tanggal berakhir tidak boleh sebelum tanggal mulai.'
          : ''

    if (!isEdit) {
      const usernameErr = !values.username.trim()
        ? 'Username wajib diisi.'
        : values.username.trim().length < 4
          ? 'Username minimal 4 karakter.'
          : ''
      const passwordErr =
        !values.password || values.password.length < 8
          ? 'Kata sandi minimal 8 karakter.'
          : ''
      const confirmErr =
        values.password !== values.passwordConfirmation
          ? 'Konfirmasi kata sandi tidak cocok.'
          : ''

      if (nameErr || startErr || endErr || usernameErr || passwordErr || confirmErr) {
        setErrors(prev => ({
          ...prev,
          fullName: nameErr || prev.fullName,
          startDate: startErr || prev.startDate,
          endDate: endErr || prev.endDate,
          username: usernameErr || prev.username,
          password: passwordErr || prev.password,
          passwordConfirmation: confirmErr || prev.passwordConfirmation
        }))

        await Swal.fire({
          title: 'Data Belum Lengkap',
          text: 'Periksa kembali kolom wajib yang ditandai error.',
          icon: 'warning'
        })
        return
      }
    } else if (nameErr || startErr || endErr) {
      setErrors(prev => ({
        ...prev,
        fullName: nameErr || prev.fullName,
        startDate: startErr || prev.startDate,
        endDate: endErr || prev.endDate
      }))

      await Swal.fire({
        title: 'Data Belum Lengkap',
        text: 'Periksa kembali kolom wajib yang ditandai error.',
        icon: 'warning'
      })
      return
    }

    setSubmitting(true)
    try {
      const attachmentEntries = Object.values(attachments).filter(
        (att): att is AttachmentFile => Boolean(att?.file)
      )

      const documentMetaList = [
        ...attachmentEntries.map(att => ({
          fieldKey: `doc_${att.key}`,
          documentType:
            att.documentType ??
            (att.key !== 'additional'
              ? ATTACHMENT_KEY_TO_DOC_TYPE[att.key]
              : 'ADDITIONAL'),
          title: att.title?.trim() || att.name,
          description: att.description?.trim() || null
        })),
        ...additionalFiles.map((att, idx) => ({
          fieldKey: `additional_${idx}`,
          documentType: att.documentType ?? 'ADDITIONAL',
          title: att.title?.trim() || att.name,
          description: att.description?.trim() || null
        }))
      ]

      const payload = {
        fullName: values.fullName.trim(),
        employeeCode: values.employeeCode.trim() || null,
        nik: values.nik.trim() || null,
        birthPlace: values.birthPlace.trim() || null,
        birthDate: values.birthDate ? values.birthDate.toISOString() : null,
        gender: values.gender ? values.gender.toUpperCase() : null,
        phone: values.phone.trim() || null,
        address: values.address.trim() || null,
        province: values.province || null,
        regency: values.regency || null,
        district: values.district || null,
        village: values.village || null,
        postalCode: values.postalCode.trim() || null,
        education: values.education || null,
        institution: values.institution.trim() || null,
        major: values.major.trim() || null,
        graduationYear: values.graduationYear
          ? Number(values.graduationYear)
          : null,
        department: values.department.trim() || null,
        workUnit: values.workUnit.trim() || null,
        rank: values.rank.trim() || null,
        grade: values.grade.trim() || null,
        employmentStatus: values.employmentStatus
          ? values.employmentStatus.toUpperCase()
          : 'ACTIVE',
        isActive: values.isActive,
        notes: values.notes.trim() || null,
        employeeType: empType,
        position: values.position.trim() || null,
        nip: values.nip.trim() || null,
        startDate: values.startDate ? values.startDate.toISOString() : null,
        endDate: values.endDate ? values.endDate.toISOString() : null,
        autoDeactivate: values.autoDeactivate,
        originInstitution: values.originInstitution.trim() || null,
        originType: values.originType || null,
        supervisorName: values.supervisorName.trim() || null,
        supervisorPhone: values.supervisorPhone.trim() || null,
        ...(!isEdit
          ? {
            username: values.username.trim(),
            email: values.email.trim() || null,
            password: values.password
          }
          : {
            email: values.email.trim() || null,
            ...(values.password.trim() ? { password: values.password } : {})
          }),
        ...(values.avatarDataUrl
          ? { avatar: values.avatarDataUrl }
          : values.avatarUrl === DEFAULT_AVATAR &&
          values.initialAvatarUrl !== DEFAULT_AVATAR
            ? { avatar: null }
            : {}),
        ...(isEdit ? { removedDocumentIds } : {}),
        documentsMeta: documentMetaList
      }

      const hasFiles = attachmentEntries.length > 0 || additionalFiles.length > 0

      const endpoint =
        isEdit && employeeId
          ? `/api/admin/employees/${encodeURIComponent(employeeId)}`
          : '/api/admin/employees'

      const method = isEdit ? 'PATCH' : 'POST'

      let res: Response

      if (hasFiles) {
        const formData = new FormData()
        formData.append('payload', JSON.stringify(payload))

        attachmentEntries.forEach(att => {
          formData.append(`doc_${att.key}`, att.file, att.name)
        })

        additionalFiles.forEach(att => {
          formData.append('doc_additional', att.file, att.name)
        })

        res = await fetch(endpoint, {
          method,
          credentials: 'include',
          body: formData
        })
      } else {
        res = await fetch(endpoint, {
          method,
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload)
        })
      }

      const json = await res.json().catch(() => null)
      if (!res.ok || json?.success === false) {
        throw new Error(
          json?.message ||
          (isEdit
            ? 'Gagal memperbarui data pegawai.'
            : 'Gagal menyimpan data pegawai baru.')
        )
      }

      if (!isMountedRef.current) return

      await Swal.fire({
        title: isEdit ? 'Perubahan Disimpan' : 'Pegawai Ditambahkan',
        text:
          json?.message ||
          (isEdit
            ? 'Data pegawai berhasil diperbarui.'
            : 'Data pegawai baru berhasil disimpan.'),
        icon: 'success',
        confirmButtonText: 'Selesai'
      })

      router.push('/admin/employees')
      router.refresh()
    } catch (err) {
      if (!isMountedRef.current) return
      await Swal.fire({
        title: 'Gagal',
        text:
          err instanceof Error
            ? err.message
            : 'Terjadi kesalahan saat menyimpan.',
        icon: 'error'
      })
    } finally {
      if (isMountedRef.current) {
        setSubmitting(false)
      }
    }
  }, [
    additionalFiles,
    attachments,
    employeeId,
    isEdit,
    removedDocumentIds,
    router,
    values
  ])

  return {
    mode,
    isEdit,
    employeeId,
    values,
    errors,
    attachments,
    additionalFiles,
    existingDocuments,
    removedDocumentIds,
    loadingInitial,
    submitting,
    updateField,
    clearError,
    setFieldError,
    validateField,
    checkUsername,
    setAttachments,
    setAdditionalFiles,
    removeExistingDocument,
    submitForm
  }
}

export type UseEmployeeFormReturn = ReturnType<typeof useEmployeeForm>
