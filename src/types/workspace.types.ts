export type WorkspaceScope = 'learning' | 'teaching'

export interface WorkspaceItem {
  id: string
  code: string
  title: string
  scope: WorkspaceScope
  status: 'active' | 'completed' | 'archived'
}
