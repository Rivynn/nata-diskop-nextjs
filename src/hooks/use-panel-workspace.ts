'use client'

import { useMemo } from 'react'
import { usePanelWorkspaceStore } from '@/store/use-panel-workspace-store'
import { isMultiWorkspacePanel } from '@/types/auth.types'

export function usePanelWorkspace() {
  const activePanel = usePanelWorkspaceStore(s => s.activePanel)
  const activeWorkspaceId = usePanelWorkspaceStore(s => s.activeWorkspaceId)
  const workspaces = usePanelWorkspaceStore(s => s.workspaces)
  const setActivePanel = usePanelWorkspaceStore(s => s.setActivePanel)
  const setActiveWorkspaceId = usePanelWorkspaceStore(s => s.setActiveWorkspaceId)
  const setWorkspaces = usePanelWorkspaceStore(s => s.setWorkspaces)
  const resetWorkspace = usePanelWorkspaceStore(s => s.resetWorkspace)

  const hasMultiWorkspace = isMultiWorkspacePanel(activePanel)

  const activeWorkspace = useMemo(
    () => workspaces.find(ws => ws.id === activeWorkspaceId) ?? null,
    [workspaces, activeWorkspaceId]
  )

  return {
    activePanel,
    activeWorkspaceId,
    activeWorkspace,
    workspaces,
    hasMultiWorkspace,
    setActivePanel,
    setActiveWorkspaceId,
    setWorkspaces,
    resetWorkspace
  }
}
