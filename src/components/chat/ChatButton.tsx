'use client'

import { useCallback, useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'

import Badge from '@mui/material/Badge'
import Fab from '@mui/material/Fab'
import Tooltip from '@mui/material/Tooltip'

const resolveChatRoute = (pathname?: string | null): string => {
  if (!pathname) return '/admin/chat'
  if (pathname.startsWith('/staff')) return '/staff/chat'
  if (pathname.startsWith('/trainer')) return '/trainer/chat'
  if (pathname.startsWith('/participant')) return '/participant/chat'
  return '/admin/chat'
}

const ChatButton = () => {
  const router = useRouter()
  const pathname = usePathname()
  const [unreadCount, setUnreadCount] = useState<number>(0)

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await fetch('/api/chat/unread', {
        method: 'GET',
        cache: 'no-store',
        credentials: 'include'
      })

      if (!res.ok) return
      const json = await res.json().catch(() => null)
      if (json?.success && typeof json.unreadCount === 'number') {
        setUnreadCount(json.unreadCount)
      }
    } catch {
      // Abaikan kesalahan jaringan sementara pada polling badge
    }
  }, [])

  useEffect(() => {
    void fetchUnreadCount()

    const handleRefresh = () => {
      void fetchUnreadCount()
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void fetchUnreadCount()
      }
    }

    window.addEventListener('chat:updated', handleRefresh)
    document.addEventListener('visibilitychange', handleVisibility)

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchUnreadCount()
      }
    }, 15000)

    return () => {
      window.removeEventListener('chat:updated', handleRefresh)
      document.removeEventListener('visibilitychange', handleVisibility)
      window.clearInterval(timer)
    }
  }, [fetchUnreadCount])

  // Sembunyikan tombol melayang saat sudah berada di halaman chat agar tidak menutupi tombol Kirim
  if (pathname?.endsWith('/chat')) {
    return null
  }

  const targetHref = resolveChatRoute(pathname)

  return (
    <Tooltip title='Pesan & Grup Pelatihan' placement='left'>
      <Fab
        aria-label={
          unreadCount > 0
            ? `Buka pesan, ${unreadCount} pesan belum dibaca`
            : 'Buka pesan dan grup pelatihan'
        }
        onClick={() => router.push(targetHref)}
        sx={{
          position: 'fixed',
          right: { xs: 20, sm: 30 },
          bottom: { xs: 82, sm: 92 },
          zIndex: theme => theme.zIndex.speedDial,

          width: 52,
          height: 52,
          minHeight: 52,
          borderRadius: '50%',

          color: '#fff',
          bgcolor: '#229D96',

          boxShadow: '0 5px 18px rgba(34, 157, 150, 0.24)',
          transition: 'transform 180ms ease, box-shadow 180ms ease',

          '&:hover': {
            bgcolor: '#198A84',
            transform: 'translateY(-2px)',
            boxShadow: '0 8px 22px rgba(34, 157, 150, 0.32)'
          }
        }}
      >
        <Badge
          badgeContent={unreadCount}
          invisible={unreadCount <= 0}
          max={99}
          color='error'
          overlap='circular'
          anchorOrigin={{
            vertical: 'top',
            horizontal: 'right'
          }}
          sx={{
            '& .MuiBadge-badge': {
              top: -7,
              right: -9,
              transform: 'none',

              minWidth: 19,
              height: 19,
              px: 0.45,

              border: '2px solid #fff',
              borderRadius: '10px',

              fontSize: '0.62rem',
              fontWeight: 800,
              lineHeight: 1,
              letterSpacing: '-0.3px',

              boxShadow: '0 2px 5px rgba(0,0,0,0.12)'
            }
          }}
        >
          <i
            className='tabler-message-circle'
            style={{
              fontSize: 23,
              lineHeight: 1
            }}
          />
        </Badge>
      </Fab>
    </Tooltip>
  )
}

export default ChatButton
