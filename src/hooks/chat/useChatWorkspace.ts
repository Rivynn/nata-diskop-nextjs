'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import type {
  ChatContactItem,
  ChatMemberInfo,
  ChatMessageItem,
  ChatRoomSummary,
  ChatWorkspacePayload
} from '@/services/chat/chat.service'
import type {
  ActiveCallSummary,
  CallMediaMode,
  JoinCallPayload
} from '@/services/chat/livekit-call.service'

export type UploadedChatAttachment = {
  url: string
  name: string
  mime: string
  size: number
  messageType: 'IMAGE' | 'FILE'
}

export function triggerChatBadgeRefresh() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('chat:updated'))
  }
}

const buildMessagesSignature = (items: ChatMessageItem[]) => {
  if (items.length === 0) return '0'
  const first = items[0]
  const last = items[items.length - 1]
  const readCount = items.reduce((acc, m) => acc + (m.isRead ? 1 : 0), 0)
  return `${items.length}:${first?.id}:${last?.id}:${readCount}`
}

export function useChatWorkspace(initialRoomId?: string | null) {
  const [workspace, setWorkspace] = useState<ChatWorkspacePayload | null>(null)
  const [activeRoomId, setActiveRoomId] = useState<string | null>(initialRoomId ?? null)
  const [messages, setMessages] = useState<ChatMessageItem[]>([])
  const [hasMoreMessages, setHasMoreMessages] = useState<boolean>(false)
  const [loadingOlder, setLoadingOlder] = useState<boolean>(false)

  const [contacts, setContacts] = useState<ChatContactItem[]>([])
  const [loadingContacts, setLoadingContacts] = useState<boolean>(false)
  const [roomMembers, setRoomMembers] = useState<ChatMemberInfo[]>([])
  const [loadingMembers, setLoadingMembers] = useState<boolean>(false)

  const [loadingWorkspace, setLoadingWorkspace] = useState<boolean>(true)
  const [loadingMessages, setLoadingMessages] = useState<boolean>(false)
  const [sending, setSending] = useState<boolean>(false)
  const [uploading, setUploading] = useState<boolean>(false)
  const [startingCall, setStartingCall] = useState<boolean>(false)
  const [incomingCalls, setIncomingCalls] = useState<ActiveCallSummary[]>([])
  const [activeRoomCall, setActiveRoomCall] = useState<ActiveCallSummary | null>(null)
  const [error, setError] = useState<string | null>(null)

  const activeRoomIdRef = useRef<string | null>(activeRoomId)
  activeRoomIdRef.current = activeRoomId
  const messagesSigRef = useRef<string>('0')

  const fetchWorkspace = useCallback(async (options?: { silent?: boolean; sync?: boolean }) => {
    const silent = options?.silent ?? false
    const sync = options?.sync ?? false

    if (!silent) {
      setLoadingWorkspace(true)
    }

    try {
      const endpoint = sync ? '/api/chat/rooms?sync=1' : '/api/chat/rooms'
      const res = await fetch(endpoint, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      })

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal memuat daftar percakapan.')
      }

      const payload = json.data as ChatWorkspacePayload
      setWorkspace(payload)

      if (activeRoomIdRef.current) {
        const stillExists = payload.rooms.some(r => r.id === activeRoomIdRef.current)
        if (!stillExists) {
          setActiveRoomId(payload.rooms[0]?.id ?? null)
        }
      }
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : 'Gagal memuat percakapan.')
      }
    } finally {
      if (!silent) {
        setLoadingWorkspace(false)
      }
    }
  }, [])

  const fetchMessages = useCallback(async (roomId: string, silent = false) => {
    if (!roomId) return
    if (!silent) {
      setLoadingMessages(true)
    }

    try {
      const res = await fetch(`/api/chat/rooms/${encodeURIComponent(roomId)}/messages?limit=60`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      })

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memuat pesan.')
      }

      const items = (json.data ?? []) as ChatMessageItem[]
      const hasMore = Boolean(json.hasMore)

      if (activeRoomIdRef.current === roomId) {
        const nextSig = buildMessagesSignature(items)
        if (!silent || nextSig !== messagesSigRef.current) {
          messagesSigRef.current = nextSig
          setMessages(items)
          setHasMoreMessages(hasMore)
        }

        setWorkspace(prev => {
          if (!prev) return prev
          let updated = false
          const nextRooms = prev.rooms.map(r => {
            if (r.id === roomId && r.unreadCount > 0) {
              updated = true
              return { ...r, unreadCount: 0 }
            }
            return r
          })
          if (!updated) return prev
          const totalUnreadCount = nextRooms.reduce((sum, r) => sum + r.unreadCount, 0)
          triggerChatBadgeRefresh()
          return { ...prev, rooms: nextRooms, totalUnreadCount }
        })
      }
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : 'Gagal memuat pesan.')
      }
    } finally {
      if (!silent) {
        setLoadingMessages(false)
      }
    }
  }, [])

  const loadOlderMessages = useCallback(async () => {
    const roomId = activeRoomIdRef.current
    const oldest = messages[0]
    if (!roomId || !oldest || loadingOlder || !hasMoreMessages) return

    setLoadingOlder(true)
    try {
      const res = await fetch(
        `/api/chat/rooms/${encodeURIComponent(roomId)}/messages?limit=50&beforeId=${encodeURIComponent(oldest.id)}`,
        {
          method: 'GET',
          headers: { Accept: 'application/json' },
          cache: 'no-store'
        }
      )

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) return

      const olderItems = (json.data ?? []) as ChatMessageItem[]
      if (activeRoomIdRef.current === roomId) {
        setMessages(prev => {
          const seen = new Set(prev.map(m => m.id))
          const merged = [...olderItems.filter(m => !seen.has(m.id)), ...prev]
          messagesSigRef.current = buildMessagesSignature(merged)
          return merged
        })
        setHasMoreMessages(Boolean(json.hasMore))
      }
    } finally {
      setLoadingOlder(false)
    }
  }, [messages, loadingOlder, hasMoreMessages])

  const searchContacts = useCallback(async (query = '') => {
    setLoadingContacts(true)
    try {
      const params = new URLSearchParams()
      if (query.trim()) params.set('q', query.trim())
      const res = await fetch(`/api/chat/contacts?${params.toString()}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      })
      const json = await res.json().catch(() => null)
      if (res.ok && json?.success) {
        setContacts((json.data ?? []) as ChatContactItem[])
      }
    } finally {
      setLoadingContacts(false)
    }
  }, [])

  const fetchRoomMembers = useCallback(async (roomId: string) => {
    if (!roomId) return
    setLoadingMembers(true)
    try {
      const res = await fetch(`/api/chat/rooms/${encodeURIComponent(roomId)}/members`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      })
      const json = await res.json().catch(() => null)
      if (res.ok && json?.success) {
        setRoomMembers((json.data ?? []) as ChatMemberInfo[])
      }
    } finally {
      setLoadingMembers(false)
    }
  }, [])

  const fetchIncomingCalls = useCallback(async () => {
    try {
      const res = await fetch('/api/chat/calls/active', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      })
      const json = await res.json().catch(() => null)
      if (res.ok && json?.success && Array.isArray(json.data)) {
        setIncomingCalls(json.data as ActiveCallSummary[])
      }
    } catch {
      // Abaikan jika LiveKit check sementara gagal
    }
  }, [])

  const fetchRoomCallStatus = useCallback(async (roomId: string) => {
    if (!roomId) {
      setActiveRoomCall(null)
      return
    }
    try {
      const res = await fetch(`/api/chat/rooms/${encodeURIComponent(roomId)}/call`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      })
      const json = await res.json().catch(() => null)
      if (activeRoomIdRef.current === roomId && res.ok && json?.success) {
        setActiveRoomCall(json.data as ActiveCallSummary)
      }
    } catch {
      // Abaikan kegagalan polling call room
    }
  }, [])

  useEffect(() => {
    void fetchWorkspace({ silent: false, sync: true })
    void fetchIncomingCalls()
  }, [fetchWorkspace, fetchIncomingCalls])

  useEffect(() => {
    setRoomMembers([])
    setActiveRoomCall(null)
    messagesSigRef.current = '0'
    if (!activeRoomId) {
      setMessages([])
      setHasMoreMessages(false)
      return
    }

    void fetchMessages(activeRoomId, false)
    void fetchRoomCallStatus(activeRoomId)
  }, [activeRoomId, fetchMessages, fetchRoomCallStatus])

  useEffect(() => {
    const msgTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && activeRoomIdRef.current) {
        void fetchMessages(activeRoomIdRef.current, true)
      }
    }, 5000)

    const callTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchIncomingCalls()
        if (activeRoomIdRef.current) {
          void fetchRoomCallStatus(activeRoomIdRef.current)
        }
      }
    }, 6000)

    const roomTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchWorkspace({ silent: true, sync: false })
      }
    }, 12000)

    return () => {
      window.clearInterval(msgTimer)
      window.clearInterval(callTimer)
      window.clearInterval(roomTimer)
    }
  }, [fetchIncomingCalls, fetchMessages, fetchRoomCallStatus, fetchWorkspace])

  const selectRoom = useCallback((roomId: string) => {
    setError(null)
    setActiveRoomId(roomId)
  }, [])

  const openDirectChat = useCallback(
    async (targetUserId: string) => {
      setError(null)
      const res = await fetch('/api/chat/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'DIRECT', targetUserId })
      })

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data?.roomId) {
        const msg = json?.message || 'Gagal membuka percakapan pribadi.'
        setError(msg)
        throw new Error(msg)
      }

      const roomId = json.data.roomId as string
      await fetchWorkspace({ silent: true, sync: false })
      setActiveRoomId(roomId)
      return roomId
    },
    [fetchWorkspace]
  )

  const openTrainingGroup = useCallback(
    async (trainingId: string) => {
      setError(null)
      const res = await fetch('/api/chat/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'TRAINING_GROUP', trainingId })
      })

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data?.roomId) {
        const msg = json?.message || 'Gagal membuka grup pelatihan.'
        setError(msg)
        throw new Error(msg)
      }

      const roomId = json.data.roomId as string
      await fetchWorkspace({ silent: true, sync: false })
      setActiveRoomId(roomId)
      return roomId
    },
    [fetchWorkspace]
  )

  const uploadAttachment = useCallback(async (file: File): Promise<UploadedChatAttachment> => {
    setUploading(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const res = await fetch('/api/chat/upload', {
        method: 'POST',
        body: formData
      })

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal mengunggah lampiran.')
      }

      return json.data as UploadedChatAttachment
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal mengunggah lampiran.'
      setError(message)
      throw err
    } finally {
      setUploading(false)
    }
  }, [])

  const sendMessage = useCallback(
    async (input: {
      body?: string
      attachment?: UploadedChatAttachment | null
      replyToId?: string | null
    }) => {
      const roomId = activeRoomIdRef.current
      if (!roomId) return null

      setSending(true)
      setError(null)

      try {
        const res = await fetch(`/api/chat/rooms/${encodeURIComponent(roomId)}/messages`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            body: input.body?.trim() || null,
            type: input.attachment?.messageType ?? 'TEXT',
            attachmentUrl: input.attachment?.url ?? null,
            attachmentName: input.attachment?.name ?? null,
            attachmentMime: input.attachment?.mime ?? null,
            attachmentSize: input.attachment?.size ?? null,
            replyToId: input.replyToId ?? null
          })
        })

        const json = await res.json().catch(() => null)
        if (!res.ok || !json?.success || !json?.data) {
          throw new Error(json?.message || 'Gagal mengirim pesan.')
        }

        const created = json.data as ChatMessageItem
        setMessages(prev => {
          const next = [...prev, created]
          messagesSigRef.current = buildMessagesSignature(next)
          return next
        })
        void fetchWorkspace({ silent: true, sync: false })
        triggerChatBadgeRefresh()
        return created
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Gagal mengirim pesan.'
        setError(message)
        throw err
      } finally {
        setSending(false)
      }
    },
    [fetchWorkspace]
  )

  const deleteMessage = useCallback(
    async (messageId: string) => {
      const roomId = activeRoomIdRef.current
      if (!roomId) return

      const res = await fetch(
        `/api/chat/rooms/${encodeURIComponent(roomId)}/messages/${encodeURIComponent(messageId)}`,
        { method: 'DELETE' }
      )

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        const message = json?.message || 'Gagal menghapus pesan.'
        setError(message)
        throw new Error(message)
      }

      setMessages(prev => {
        const next = prev.filter(m => m.id !== messageId)
        messagesSigRef.current = buildMessagesSignature(next)
        return next
      })
      void fetchWorkspace({ silent: true, sync: false })
    },
    [fetchWorkspace]
  )

  const startOrJoinCall = useCallback(
    async (roomId: string, mode: CallMediaMode): Promise<JoinCallPayload> => {
      setStartingCall(true)
      setError(null)
      try {
        const res = await fetch(`/api/chat/rooms/${encodeURIComponent(roomId)}/call`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode })
        })

        const json = await res.json().catch(() => null)
        if (!res.ok || !json?.success || !json?.data) {
          throw new Error(json?.message || 'Gagal memulai panggilan.')
        }

        if (activeRoomIdRef.current === roomId) {
          void fetchMessages(roomId, true)
        }
        void fetchIncomingCalls()
        return json.data as JoinCallPayload
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Gagal memulai panggilan.'
        setError(message)
        throw err
      } finally {
        setStartingCall(false)
      }
    },
    [fetchIncomingCalls, fetchMessages]
  )

  const leaveOrEndCall = useCallback(
    async (roomId: string) => {
      try {
        await fetch(`/api/chat/rooms/${encodeURIComponent(roomId)}/call`, {
          method: 'DELETE'
        })
      } finally {
        void fetchIncomingCalls()
        if (activeRoomIdRef.current === roomId) {
          void fetchRoomCallStatus(roomId)
          void fetchMessages(roomId, true)
        }
      }
    },
    [fetchIncomingCalls, fetchMessages, fetchRoomCallStatus]
  )

  const activeRoom: ChatRoomSummary | null = useMemo(() => {
    if (!workspace || !activeRoomId) return null
    return workspace.rooms.find(r => r.id === activeRoomId) ?? null
  }, [workspace, activeRoomId])

  return {
    workspace,
    activeRoomId,
    activeRoom,
    messages,
    hasMoreMessages,
    loadingOlder,
    contacts,
    loadingContacts,
    roomMembers,
    loadingMembers,
    loadingWorkspace,
    loadingMessages,
    sending,
    uploading,
    startingCall,
    incomingCalls,
    activeRoomCall,
    error,
    setError,
    refreshWorkspace: () => fetchWorkspace({ silent: false, sync: true }),
    selectRoom,
    loadOlderMessages,
    searchContacts,
    fetchRoomMembers,
    openDirectChat,
    openTrainingGroup,
    uploadAttachment,
    sendMessage,
    deleteMessage,
    startOrJoinCall,
    leaveOrEndCall
  }
}
