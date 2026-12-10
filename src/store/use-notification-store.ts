import { create } from 'zustand'
import type { InboxNotificationItem, ToastNotice, ToastSeverity } from '@/types/notification.types'

interface NotificationState {
  toasts: ToastNotice[]
  inboxItems: InboxNotificationItem[]
  pushToast: (notice: Omit<ToastNotice, 'id'>) => string
  notifySuccess: (message: string, title?: string) => string
  notifyError: (message: string, title?: string, traceId?: string) => string
  notifyInfo: (message: string, title?: string) => string
  dismissToast: (id: string) => void
  clearToasts: () => void
  setInboxItems: (items: InboxNotificationItem[]) => void
  markInboxRead: (id: string) => void
  markAllInboxRead: () => void
}

function makeToastId(): string {
  return `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

export const useNotificationStore = create<NotificationState>()(set => ({
  toasts: [],
  inboxItems: [],
  pushToast: notice => {
    const id = makeToastId()
    set(state => ({
      toasts: [...state.toasts, { ...notice, id }]
    }))
    return id
  },
  notifySuccess: (message, title = 'Berhasil') => {
    const id = makeToastId()
    const item: ToastNotice = { id, title, message, severity: 'success' as ToastSeverity }
    set(state => ({ toasts: [...state.toasts, item] }))
    return id
  },
  notifyError: (message, title = 'Terjadi Kesalahan', traceId) => {
    const id = makeToastId()
    const item: ToastNotice = { id, title, message, severity: 'error' as ToastSeverity, traceId }
    set(state => ({ toasts: [...state.toasts, item] }))
    return id
  },
  notifyInfo: (message, title = 'Informasi') => {
    const id = makeToastId()
    const item: ToastNotice = { id, title, message, severity: 'info' as ToastSeverity }
    set(state => ({ toasts: [...state.toasts, item] }))
    return id
  },
  dismissToast: id =>
    set(state => ({
      toasts: state.toasts.filter(item => item.id !== id)
    })),
  clearToasts: () => set({ toasts: [] }),
  setInboxItems: items => set({ inboxItems: items }),
  markInboxRead: id =>
    set(state => ({
      inboxItems: state.inboxItems.map(item => (item.id === id ? { ...item, isRead: true } : item))
    })),
  markAllInboxRead: () =>
    set(state => ({
      inboxItems: state.inboxItems.map(item => ({ ...item, isRead: true }))
    }))
}))
