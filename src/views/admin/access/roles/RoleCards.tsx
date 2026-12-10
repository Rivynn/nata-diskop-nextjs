'use client'

// React Imports
import { useRef } from 'react'

// MUI Imports
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import Typography from '@mui/material/Typography'
import Avatar from '@mui/material/Avatar'
import AvatarGroup from '@mui/material/AvatarGroup'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Chip from '@mui/material/Chip'
import Skeleton from '@mui/material/Skeleton'

// Component Imports
import RoleDialog from '@components/dialogs/role-dialog'
import OpenDialogOnElementClick from '@components/dialogs/OpenDialogOnElementClick'

// Hook Imports
import { useRoleCards } from '@/hooks/roles/useRoleCards'

// Style Imports
import styles from './styles.module.css'

const RoleCards = () => {
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({})

  const {
    roles,
    hoveredRole,
    copiedKey,
    isLoading,
    handleMouseMove,
    handleMouseEnter,
    handleMouseLeave,
    handleCopyRole
  } = useRoleCards(cardRefs)

  if (isLoading && roles.length === 0) {
    return (
      <Grid container spacing={6}>
        {Array.from({ length: 3 }).map((_, idx) => (
          <Grid size={{ xs: 12, sm: 6, lg: 4 }} key={idx}>
            <Skeleton variant='rounded' height={230} />
          </Grid>
        ))}
      </Grid>
    )
  }

  return (
    <Grid container spacing={6} className='items-stretch'>
      {roles.map(item => {
        const roleKey = `${item.id}-${item.key.toLowerCase()}`

        return (
          <Grid size={{ xs: 12, sm: 6, lg: 4 }} key={item.id} className='flex'>
            <div
              ref={element => {
                cardRefs.current[roleKey] = element
              }}
              className={`w-full flex ${styles.roleCardWrapper} ${
                hoveredRole === item.key
                  ? styles.roleCardWrapperHovered
                  : ''
              }`}
              onMouseMove={event => handleMouseMove(event, roleKey)}
              onMouseEnter={() => handleMouseEnter(item.key)}
              onMouseLeave={() => handleMouseLeave(roleKey)}
            >
              <Card
                className={`w-full h-full flex flex-col ${styles.roleCard} ${
                  styles[`roleCard${item.key}`] || ''
                }`}
              >
                {/* Decorative Glow */}
                <div className={styles.roleGlow} />

                {/* Mouse Light */}
                <div className={styles.mouseLight} />

                <CardContent className={`flex-1 flex flex-col justify-between ${styles.cardContent}`}>
                  {/* =========================================
                      HEADER
                  ========================================= */}
                  <div className={styles.cardHeader}>
                    <div className={styles.userCount}>
                      <Typography
                        variant='body2'
                        className={styles.userCountText}
                      >
                        Total
                      </Typography>

                      <Typography
                        variant='body2'
                        className={styles.userCountNumber}
                      >
                        {item.totalUsers}
                      </Typography>

                      <Typography
                        variant='body2'
                        className={styles.userCountText}
                      >
                        pengguna
                      </Typography>
                    </div>

                    <AvatarGroup
                      max={3}
                      total={item.totalUsers}
                      className={styles.avatarGroup}
                    >
                      {item.users.map(user => (
                        <Tooltip
                          key={user.id}
                          arrow
                          placement='top'
                          title={
                            <div className={styles.avatarTooltip}>
                              <span className={styles.avatarTooltipName}>
                                {user.name}
                              </span>

                              <span
                                className={styles.avatarTooltipUsername}
                              >
                                @{user.username}
                              </span>
                            </div>
                          }
                        >
                          <Avatar
                            alt={user.name}
                            src={user.avatar}
                            className={styles.roleAvatar}
                            sx={{
                              backgroundColor: user.avatarColor
                            }}
                          />
                        </Tooltip>
                      ))}
                    </AvatarGroup>
                  </div>

                  {/* =========================================
                      ROLE CONTENT
                  ========================================= */}
                  <div className={`flex-1 items-center ${styles.roleContent}`}>
                    <div className={`${styles.roleIconWrapper} shrink-0`}>
                      <div className={styles.roleIcon}>
                        <i className={item.icon} />
                      </div>
                    </div>

                    <div className={`${styles.roleInfo} min-w-0 flex-1`}>
                      <div className='flex items-center justify-between gap-2 mb-1.5'>
                        <Typography
                          variant='h6'
                          noWrap
                          title={item.title}
                          className={`${styles.roleTitle} min-w-0`}
                        >
                          {item.title}
                        </Typography>

                        <Chip
                          label={item.key}
                          size='small'
                          variant='tonal'
                          color={item.color}
                          className={`${styles.roleChip} shrink-0`}
                        />
                      </div>

                      <Typography
                        variant='body2'
                        color='text.secondary'
                        title={item.description}
                        className={`${styles.roleDescription} line-clamp-2 min-h-[40px]`}
                      >
                        {item.description}
                      </Typography>
                    </div>
                  </div>

                  {/* =========================================
                      FOOTER / ACTIONS
                  ========================================= */}
                  <div className={`${styles.cardFooter} mt-auto pt-3`}>
                    <Typography
                      variant='caption'
                      className={styles.systemRole}
                    >
                      Role sistem
                    </Typography>

                    <div className={styles.actionButtons}>
                      {/* =====================================
                          EDIT ROLE
                      ===================================== */}
                      <Tooltip
                        title='Edit tampilan role'
                        arrow
                        placement='top'
                      >
                        <span>
                          <OpenDialogOnElementClick
                            element={IconButton}
                            elementProps={{
                              size: 'small',
                              className: styles.actionButton,
                              'aria-label': `Edit ${item.title}`,
                              children: <i className='tabler-edit' />
                            }}
                            dialog={RoleDialog}
                            dialogProps={{
                              title: item.title,
                              roleId: item.id,
                              roleKey: item.key,
                              description: item.description
                            }}
                          />
                        </span>
                      </Tooltip>

                      {/* =====================================
                          VIEW PERMISSIONS
                      ===================================== */}
                      <Tooltip
                        title='Lihat hak akses'
                        arrow
                        placement='top'
                      >
                        <IconButton
                          size='small'
                          className={styles.actionButton}
                          aria-label={`Lihat hak akses ${item.title}`}
                        >
                          <i className='tabler-shield-check' />
                        </IconButton>
                      </Tooltip>

                      {/* =====================================
                          COPY ROLE KEY
                      ===================================== */}
                      <Tooltip
                        title={copiedKey === item.key ? 'Tersalin!' : 'Salin kode role'}
                        arrow
                        placement='top'
                      >
                        <IconButton
                          size='small'
                          className={styles.actionButton}
                          aria-label={`Salin kode ${item.key}`}
                          onClick={() => handleCopyRole(item.key)}
                        >
                          <i className={copiedKey === item.key ? 'tabler-check' : 'tabler-copy'} />
                        </IconButton>
                      </Tooltip>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </Grid>
        )
      })}
    </Grid>
  )
}

export default RoleCards
