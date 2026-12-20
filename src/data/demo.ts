import type { FamilyRequest, InventoryItem } from '../types'

export const demoInventory: InventoryItem[] = [
  { id: 'item-blanket', name: 'Blanket', size: 'All sizes', quantity: 3 },
  { id: 'item-sweater-medium', name: 'Sweater', size: 'Medium', quantity: 1 },
  { id: 'item-sweater-child', name: 'Sweater', size: 'Child', quantity: 1 },
  { id: 'item-sweater-large', name: 'Sweater', size: 'Large', quantity: 0 },
]

export const demoRequests: FamilyRequest[] = [
  {
    id: 'family-a',
    label: 'Family A',
    priority: false,
    items: [
      { itemId: 'item-blanket', quantity: 1 },
      { itemId: 'item-sweater-medium', quantity: 1 },
      { itemId: 'item-sweater-child', quantity: 1 },
    ],
  },
  {
    id: 'family-b',
    label: 'Family B',
    priority: false,
    items: [
      { itemId: 'item-blanket', quantity: 1 },
      { itemId: 'item-sweater-medium', quantity: 1 },
    ],
  },
  {
    id: 'family-c',
    label: 'Family C',
    priority: false,
    items: [
      { itemId: 'item-blanket', quantity: 1 },
      { itemId: 'item-sweater-child', quantity: 1 },
    ],
  },
  {
    id: 'family-d',
    label: 'Family D',
    priority: false,
    items: [
      { itemId: 'item-blanket', quantity: 1 },
      { itemId: 'item-sweater-large', quantity: 1 },
    ],
  },
]