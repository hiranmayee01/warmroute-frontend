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