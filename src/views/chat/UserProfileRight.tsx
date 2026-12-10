'use client'

import Avatar from '@mui/material/Avatar'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'

import AvatarWithBadge from './AvatarWithBadge'
import type { ChatMemberInfo, ChatRoomSummary } from '@/services/chat/chat.service'

type Props = {
  open: boolean
  handleClose: () => void
  room: ChatRoomSummary
  members: ChatMemberInfo[]
  loadingMembers: boolean
  currentUserId: string
  isBelowSmScreen: boolean
  onStartDirectChat: (userId: string) => void
}

const UserProfileRight = ({
  open,
  handleClose,
  room,
  members,
  loadingMembers,
  currentUserId,
  isBelowSmScreen,
  onStartDirectChat
}: Props) => {
  const isGroup = room.type === 'TRAINING_GROUP'

  return (
    <Drawer
      open={open}
      anchor='right'
      variant='persistent'
      ModalProps={{ keepMounted: true }}
      sx={{
        zIndex: 12,
        '& .MuiDrawer-paper': {
          width: isBelowSmScreen ? '100%' : '350px',
          position: 'absolute',
          border: 0,
          borderLeft: '1px solid var(--mui-palette-divider)',
          display: 'flex',
          flexDirection: 'column'
        }
      }}
    >
      <IconButton className='absolute block-start-4 inline-end-4' onClick={handleClose}>
        <i className='tabler-x text-xl' />
      </IconButton>

      <div className='flex flex-col items-center justify-center gap-3 mbs-6 pli-6 pbs-6 pbe-3 text-center'>
        {isGroup ? (
          <Avatar
            sx={{
              width: 72,
              height: 72,
              bgcolor: 'primary.main',
              color: 'primary.contrastText'
            }}
          >
            <i className='tabler-users-group text-3xl' />
          </Avatar>
        ) : (
          <AvatarWithBadge
            alt={room.title}
            src={room.avatarUrl ?? undefined}
            color='primary'
            badgeColor='success'
            className='bs-[72px] is-[72px] text-2xl'
            badgeSize={12}
          />
        )}

        <div>
          <Typography variant='h6'>{room.title}</Typography>
          <Typography variant='body2' color='text.secondary'>
            {isGroup
              ? `${room.trainingCode || 'Grup Pelatihan'} · ${room.memberCount} anggota`
              : room.peerUser?.roleLabel || 'Pengguna'}
          </Typography>
        </div>
      </div>

      <Divider className='my-1' />

      <div className='min-h-0 flex-1 overflow-y-auto p-5'>
        {isGroup ? (
          <div>
            <Typography className='mb-3 block uppercase font-semibold' variant='caption' color='text.disabled'>
              Anggota Grup ({members.length || room.memberCount})
            </Typography>

            <div className='flex flex-col gap-3'>
              {loadingMembers && members.length === 0 ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} variant='rounded' height={46} />
                ))
              ) : (
                members.map(member => (
                  <div key={member.userId} className='flex items-center gap-3'>
                    <Avatar
                      src={member.avatarUrl ?? undefined}
                      alt={member.fullName}
                      sx={{ width: 36, height: 36 }}
                    >
                      {member.fullName.charAt(0)}
                    </Avatar>

                    <div className='min-w-0 flex-1'>
                      <Typography variant='body2' className='truncate font-medium'>
                        {member.fullName}
                      </Typography>
                      <Typography variant='caption' color='text.secondary' className='truncate block'>
                        {member.roleLabel}
                        {member.contextLabel ? ` · ${member.contextLabel}` : ''}
                      </Typography>
                    </div>

                    {member.userId === currentUserId ? (
                      <Chip size='small' label='Anda' variant='tonal' color='primary' />
                    ) : (
                      <Button
                        size='small'
                        variant='tonal'
                        onClick={() => {
                          handleClose()
                          onStartDirectChat(member.userId)
                        }}
                      >
                        Chat
                      </Button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className='flex flex-col gap-3'>
            <Typography className='uppercase font-semibold' variant='caption' color='text.disabled'>
              Informasi Kontak
            </Typography>
            <List className='plb-0'>
              <ListItem className='px-0 py-2 gap-2'>
                <ListItemIcon>
                  <i className='tabler-mail' />
                </ListItemIcon>
                <ListItemText primary={room.peerUser?.email || 'Email tidak tersedia'} />
              </ListItem>
              <ListItem className='px-0 py-2 gap-2'>
                <ListItemIcon>
                  <i className='tabler-id-badge-2' />
                </ListItemIcon>
                <ListItemText primary={room.peerUser?.subtitle || room.peerUser?.roleLabel || '-'} />
              </ListItem>
            </List>
          </div>
        )}
      </div>
    </Drawer>
  )
}

export default UserProfileRight
