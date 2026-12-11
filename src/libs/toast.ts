'use client'

import { toast } from 'react-toastify'
import type { Id, ToastOptions, UpdateOptions } from 'react-toastify'

const DEFAULT_OPTIONS: ToastOptions = {
  autoClose: 3500,
  closeOnClick: true,
  pauseOnHover: true,
  draggable: true
}

const normalizeMessage = (message: string | undefined | null, fallback: string): string => {
  const clean = typeof message === 'string' ? message.trim() : ''
  return clean || fallback
}

export const notify = {
  success(message: string, options?: ToastOptions): Id {
    return toast.success(normalizeMessage(message, 'Berhasil diproses.'), {
      ...DEFAULT_OPTIONS,
      ...options
    })
  },

  error(message: string, options?: ToastOptions): Id {
    return toast.error(normalizeMessage(message, 'Terjadi kesalahan. Silakan coba lagi.'), {
      ...DEFAULT_OPTIONS,
      autoClose: 4500,
      ...options
    })
  },

  warning(message: string, options?: ToastOptions): Id {
    return toast.warning(normalizeMessage(message, 'Perhatian.'), {
      ...DEFAULT_OPTIONS,
      autoClose: 4000,
      ...options
    })
  },

  info(message: string, options?: ToastOptions): Id {
    return toast.info(normalizeMessage(message, 'Informasi.'), {
      ...DEFAULT_OPTIONS,
      ...options
    })
  },

  loading(message = 'Sedang memproses...', options?: ToastOptions): Id {
    return toast.loading(message, {
      ...DEFAULT_OPTIONS,
      ...options
    })
  },

  update(id: Id, options: UpdateOptions): void {
    toast.update(id, {
      autoClose: 3500,
      isLoading: false,
      closeOnClick: true,
      ...options
    })
  },

  dismiss(id?: Id): void {
    toast.dismiss(id)
  },

  result(
    ok: boolean,
    successMessage: string,
    errorMessage?: string,
    options?: ToastOptions
  ): Id {
    return ok
      ? notify.success(successMessage, options)
      : notify.error(errorMessage || 'Gagal memproses permintaan.', options)
  },

  promise<T>(
    targetPromise: Promise<T> | (() => Promise<T>),
    messages: {
      pending: string
      success: string
      error: string
    },
    options?: ToastOptions
  ): Promise<T> {
    return toast.promise(targetPromise, messages, {
      ...DEFAULT_OPTIONS,
      ...options
    }) as Promise<T>
  }
}

export { toast }
export default notify
