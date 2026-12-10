export type PanelRole = 'admin' | 'employee' | 'participant' | 'instructor' | 'vendor'

export const MULTI_WORKSPACE_PANELS: readonly PanelRole[] = ['participant', 'instructor'] as const

export function isMultiWorkspacePanel(panel: PanelRole | null | undefined): boolean {
  return Boolean(panel && MULTI_WORKSPACE_PANELS.includes(panel))
}

export interface SessionUser {
  id: string
  name: string
  email: string
  avatarUrl?: string | null
  allowedPanels: PanelRole[]
  activePanel: PanelRole
}
