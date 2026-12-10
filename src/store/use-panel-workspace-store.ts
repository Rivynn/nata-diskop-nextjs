import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { configureApiClient } from '@/libs/axios'
import { isMultiWorkspacePanel, type PanelRole } from '@/types/auth.types'
import type { WorkspaceItem } from '@/types/workspace.types'

interface PanelWorkspaceState {
  activePanel: PanelRole | null
  activeWorkspaceId: string | null
  workspaces: WorkspaceItem[]
  setActivePanel: (panel: PanelRole | null) => void
  setActiveWorkspaceId: (workspaceId: string | null) => void
  setWorkspaces: (workspaces: WorkspaceItem[]) => void
  resetWorkspace: () => void
}

export const usePanelWorkspaceStore = create<PanelWorkspaceState>()(
  persist(
    set => ({
      activePanel: null,
      activeWorkspaceId: null,
      workspaces: [],
      setActivePanel: panel =>
        set(state => ({
          activePanel: panel,
          activeWorkspaceId: isMultiWorkspacePanel(panel) ? state.activeWorkspaceId : null
        })),
      setActiveWorkspaceId: workspaceId => set({ activeWorkspaceId: workspaceId }),
      setWorkspaces: workspaces =>
        set(state => {
          const exists = workspaces.some(ws => ws.id === state.activeWorkspaceId)
          return {
            workspaces,
            activeWorkspaceId: exists ? state.activeWorkspaceId : (workspaces[0]?.id ?? null)
          }
        }),
      resetWorkspace: () => set({ activeWorkspaceId: null, workspaces: [] })
    }),
    {
      name: 'nata-diskop-panel-workspace'
    }
  )
)

configureApiClient({
  getWorkspaceId: () => usePanelWorkspaceStore.getState().activeWorkspaceId
})
