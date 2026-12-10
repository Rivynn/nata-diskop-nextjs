'use client'

// React Imports
import type { ReactNode } from 'react'

// MUI Imports
import { useTheme } from '@mui/material/styles'

// Third-party Imports
import PerfectScrollbar from 'react-perfect-scrollbar'

// Type Imports
import type { VerticalMenuContextProps } from '@menu/components/vertical-menu/Menu'
import type { MenuBadgeKey, MenuBadgesMap } from '@/hooks/layout/useMenuBadges'

// Component Imports
import { Menu, SubMenu, MenuItem, MenuSection } from '@menu/vertical-menu'

// Hook Imports
import useVerticalNav from '@menu/hooks/useVerticalNav'

// Styled Component Imports
import StyledVerticalNavExpandIcon from '@menu/styles/vertical/StyledVerticalNavExpandIcon'

// Style Imports
import menuItemStyles from '@core/styles/vertical/menuItemStyles'
import menuSectionStyles from '@core/styles/vertical/menuSectionStyles'

// Component Imports
import CustomChip from '@core/components/mui/Chip'

type MenuItemData = {
  label: string
  href?: string
  icon?: string | ReactNode
  badge?: string | number
  badgeKey?: MenuBadgeKey
  badgeColor?: 'primary' | 'secondary' | 'success' | 'error' | 'warning' | 'info'
  children?: MenuItemData[]
}

type MenuSectionData = {
  type: 'section'
  label: string
  children: MenuItemData[]
}

type MenuData = MenuSectionData[]

type Props = {
  scrollMenu: (container: any, isPerfectScrollbar: boolean) => void
  menuData: MenuData
  badges?: MenuBadgesMap
}

type RenderExpandIconProps = {
  open?: boolean
  transitionDuration?: VerticalMenuContextProps['transitionDuration']
}

const RenderExpandIcon = ({
                            open,
                            transitionDuration
                          }: RenderExpandIconProps) => (
  <StyledVerticalNavExpandIcon
    open={open}
    transitionDuration={transitionDuration}
  >
    <i className='tabler-chevron-right' />
  </StyledVerticalNavExpandIcon>
)

const renderIcon = (icon?: string | ReactNode) => {
  if (!icon) return null

  if (typeof icon === 'string') {
    return <i className={`${icon} shrink-0`} />
  }

  return icon
}

const formatBadgeValue = (value?: string | number): string | null => {
  if (value === undefined || value === null || value === '') return null

  if (typeof value === 'number') {
    if (value <= 0) return null

    return value > 99 ? '99+' : String(value)
  }

  const trimmed = String(value).trim()

  if (!trimmed || trimmed === '0') return null

  const numeric = Number(trimmed)

  if (!Number.isNaN(numeric)) {
    if (numeric <= 0) return null

    return numeric > 99 ? '99+' : String(numeric)
  }

  return trimmed
}

const renderBadge = (
  badgeValue: string | number | undefined,
  badgeColor: MenuItemData['badgeColor'] = 'error',
  hideBadge: boolean
) => {
  if (hideBadge) return null

  const formatted = formatBadgeValue(badgeValue)

  if (!formatted) return null

  return (
    <span className='inline-flex items-center shrink-0 mis-2'>
      <CustomChip
        size='small'
        label={formatted}
        color={badgeColor}
        round='true'
      />
    </span>
  )
}

const VerticalMenu = ({ scrollMenu, menuData, badges }: Props) => {
  // Hooks
  const theme = useTheme()
  const verticalNavOptions = useVerticalNav()

  // Vars
  const {
    isCollapsed,
    isHovered,
    isBreakpointReached,
    transitionDuration
  } = verticalNavOptions

  const hideBadge = Boolean(isCollapsed && !isHovered && !isBreakpointReached)

  const renderMenuItems = (items: MenuItemData[]): ReactNode =>
    items.map((item, index) => {
      const key = `${item.label}-${item.href ?? index}`

      const resolvedBadge =
        item.badgeKey && badges?.[item.badgeKey] !== undefined
          ? badges[item.badgeKey]
          : item.badge

      if (item.children?.length) {
        return (
          <SubMenu
            key={key}
            label={<span className='min-w-0 flex-1 truncate'>{item.label}</span>}
            icon={renderIcon(item.icon)}
            suffix={renderBadge(resolvedBadge, item.badgeColor, hideBadge)}
          >
            {renderMenuItems(item.children)}
          </SubMenu>
        )
      }

      return (
        <MenuItem
          key={key}
          href={item.href}
          icon={renderIcon(item.icon)}
          suffix={renderBadge(resolvedBadge, item.badgeColor, hideBadge)}
        >
          <span className='min-w-0 flex-1 truncate'>{item.label}</span>
        </MenuItem>
      )
    })

  const ScrollWrapper = isBreakpointReached
    ? 'div'
    : PerfectScrollbar

  return (
    <ScrollWrapper
      {...(isBreakpointReached
        ? {
          className: 'bs-full overflow-y-auto overflow-x-hidden',
          onScroll: (container: any) =>
            scrollMenu(container, false)
        }
        : {
          options: {
            wheelPropagation: false,
            suppressScrollX: true
          },
          onScrollY: (container: any) =>
            scrollMenu(container, true)
        })}
    >
      <Menu
        popoutMenuOffset={{ mainAxis: 23 }}
        menuItemStyles={menuItemStyles(
          verticalNavOptions,
          theme
        )}
        renderExpandIcon={({ open }) => (
          <RenderExpandIcon
            open={open}
            transitionDuration={transitionDuration}
          />
        )}
        renderExpandedMenuItemIcon={{
          icon: <i className='tabler-circle text-xs' />
        }}
        menuSectionStyles={menuSectionStyles(
          verticalNavOptions,
          theme
        )}
      >
        {menuData.map(section => (
          <MenuSection
            key={section.label}
            label={section.label}
          >
            {renderMenuItems(section.children)}
          </MenuSection>
        ))}
      </Menu>
    </ScrollWrapper>
  )
}

export default VerticalMenu
