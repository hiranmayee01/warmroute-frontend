export type InventoryItem = {
  id: string
  name: string
  size: string
  quantity: number
}

export type FamilyRequestItem = {
  itemId: string
  quantity: number
}

export type FamilyRequest = {
  id: string
  label: string
  priority: boolean
  items: FamilyRequestItem[]
}
export type PackedKit = {
  id: string
  label: string
  priority: boolean
  items: { name: string; size: string; quantity: number }[]
  packedAt: string
}

export type Recommendation = {
  itemId: string
  complete: number
  priorityComplete: number
  gain: number
  priorityGain: number
  selectedIds: string[]
}

export type AllocationPlan = {
  selectedIds: string[]
  complete: number
  priorityComplete: number
  fifoIds: string[]
  remaining: Record<string, number>
  recommendations: Recommendation[]
  waiting: { requestId: string; missing: FamilyRequestItem[] }[]
}

export type Workspace = {
  version: number
  mode: 'demo' | 'empty'
  inventory: InventoryItem[]
  requests: FamilyRequest[]
  packed: PackedKit[]
  plan: AllocationPlan
}
