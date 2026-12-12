'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { ConnectionState, Room, RoomEvent, type RemoteParticipant } from 'livekit-client'

export type LivekitDataStatus = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'error'

type UseLivekitDataChannelOptions<T extends { type: string }> = {
  tokenUrl: string | null
  enabled: boolean
  onMessage: (payload: T, senderIdentity: string | null) => void
}

const textEncoder = new TextEncoder()
const textDecoder = new TextDecoder()

export function useLivekitDataChannel<T extends { type: string }>({
  tokenUrl,
  enabled,
  onMessage
}: UseLivekitDataChannelOptions<T>) {
  const [status, setStatus] = useState<LivekitDataStatus>('idle')
  const roomRef = useRef<Room | null>(null)
  const onMessageRef = useRef(onMessage)

  useEffect(() => {
    onMessageRef.current = onMessage
  }, [onMessage])

  useEffect(() => {
    if (!enabled || !tokenUrl) {
      setStatus('idle')
      return
    }

    let cancelled = false
    let activeRoom: Room | null = null

    const connectDataRoom = async () => {
      setStatus('connecting')
      try {
        const res = await fetch(tokenUrl, { cache: 'no-store' })
        const json = await res.json().catch(() => null)
        if (!res.ok || !json?.success || !json?.data?.token || !json?.data?.serverUrl) {
          throw new Error(json?.message || 'Gagal memuat token LiveKit DataChannel.')
        }

        if (cancelled) return

        const room = new Room({
          adaptiveStream: false,
          dynacast: false
        })
        activeRoom = room
        roomRef.current = room

        room.on(RoomEvent.ConnectionStateChanged, (state: ConnectionState) => {
          if (cancelled) return
          if (state === ConnectionState.Connected) {
            setStatus('connected')
          } else if (state === ConnectionState.Reconnecting) {
            setStatus('reconnecting')
          } else if (state === ConnectionState.Connecting) {
            setStatus('connecting')
          } else {
            setStatus('idle')
          }
        })

        room.on(
          RoomEvent.DataReceived,
          (payload: Uint8Array, participant?: RemoteParticipant) => {
            if (cancelled) return
            try {
              const decoded = textDecoder.decode(payload)
              const parsed = JSON.parse(decoded) as unknown
              if (
                parsed &&
                typeof parsed === 'object' &&
                'type' in parsed &&
                typeof (parsed as { type?: unknown }).type === 'string'
              ) {
                onMessageRef.current(parsed as T, participant?.identity ?? null)
              }
            } catch {
              // Abaikan paket non-JSON
            }
          }
        )

        await room.connect(json.data.serverUrl as string, json.data.token as string)
        if (!cancelled) {
          setStatus('connected')
        }
      } catch {
        if (!cancelled) {
          setStatus('error')
        }
      }
    }

    void connectDataRoom()

    return () => {
      cancelled = true
      if (roomRef.current === activeRoom) {
        roomRef.current = null
      }
      if (activeRoom) {
        void activeRoom.disconnect()
      }
      setStatus('idle')
    }
  }, [enabled, tokenUrl])

  const publish = useCallback(async (payload: T, reliable = true) => {
    const room = roomRef.current
    if (!room || room.state !== ConnectionState.Connected) return
    try {
      const encoded = textEncoder.encode(JSON.stringify(payload))
      await room.localParticipant.publishData(new Uint8Array(encoded), { reliable })
    } catch {
      // Abaikan jika koneksi sedang transisi
    }
  }, [])

  return {
    status,
    publish
  }
}
