import { useState, type FormEvent } from 'react'
import type { InventoryItem } from '../types'

type InventoryFormProps = {
  items: InventoryItem[]
  onAdd: (item: Omit<InventoryItem, 'id'>) => void
  onUpdate: (id: string, item: Omit<InventoryItem, 'id'>) => void
  onDelete: (id: string) => void
  protectedIds: string[]
}

const sizes = ['All sizes', 'Child', 'Small', 'Medium', 'Large', 'XL']

function InventoryForm({
  items,
  onAdd,
  onUpdate,
  onDelete,
  protectedIds,
}: InventoryFormProps) {
  const [name, setName] = useState('')
  const [size, setSize] = useState('All sizes')
  const [quantity, setQuantity] = useState('1')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [error, setError] = useState('')

  function resetForm() {
    setName('')
    setSize('All sizes')
    setQuantity('1')
    setEditingId(null)
    setError('')
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedName = name.trim()
    const parsedQuantity = Number(quantity)

    if (!trimmedName) {
      setError('Enter an item name, such as Blanket or Sweater.')
      return
    }

    if (quantity.trim() === '' || !Number.isInteger(parsedQuantity) || parsedQuantity < 0) {
      setError('Quantity must be a whole number that is zero or greater.')
      return
    }

    const duplicate = items.some(
      (item) =>
        item.id !== editingId &&
        item.name.trim().toLowerCase() === trimmedName.toLowerCase() &&
        item.size === size,
    )

    if (duplicate) {
      setError('That item and size are already in inventory. Edit the existing row instead.')
      return
    }

    const details = { name: trimmedName, size, quantity: parsedQuantity }

    if (editingId) {
      onUpdate(editingId, details)
    } else {
      onAdd(details)
    }

    resetForm()
  }

  function startEditing(item: InventoryItem) {
    setName(item.name)
    setSize(item.size)
    setQuantity(String(item.quantity))
    setEditingId(item.id)
    setError('')
  }

  return (
    <div className="inventory-layout">
      <section className="panel form-panel" aria-labelledby="inventory-form-title">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">DONATION STOCK</p>
            <h2 id="inventory-form-title">{editingId ? 'Edit item' : 'Add an item'}</h2>
          </div>
          <span className="form-badge">Local workspace</span>
        </div>

        <form className="record-form" onSubmit={handleSubmit} noValidate>
          <label className="field">
            <span>Item name</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="For example, Blanket"
              autoComplete="off"
            />
          </label>

          <label className="field">
            <span>Size</span>
            <select value={size} onChange={(event) => setSize(event.target.value)}>
              {sizes.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>

          <label className="field">
            <span>Available quantity</span>
            <input
              type="number"
              min="0"
              step="1"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              aria-describedby={error ? 'inventory-error' : 'quantity-help'}
            />
            {!error && <small id="quantity-help">Use a whole number. Zero is allowed.</small>}
          </label>

          {error && <p className="form-error" id="inventory-error" role="alert">{error}</p>}

          <div className="form-actions">
            <button className="primary-button" type="submit">
              {editingId ? 'Save changes' : 'Add to inventory'}
            </button>
            {editingId && <button className="secondary-button" type="button" onClick={resetForm}>Cancel</button>}
          </div>
        </form>
      </section>

      <section className="panel table-panel" aria-labelledby="inventory-list-title">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">CURRENT DONATIONS</p>
            <h2 id="inventory-list-title">Inventory items <span className="count-pill">{items.length}</span></h2>
          </div>
          <span className="form-badge">Sample workspace</span>
        </div>

        {items.length === 0 ? (
          <div className="empty-state">
            <span className="placeholder-icon" aria-hidden="true">▤</span>
            <p>No inventory items yet. Add the first donation using the form.</p>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead><tr><th scope="col">Item</th><th scope="col">Size</th><th scope="col">Quantity</th><th scope="col">Actions</th></tr></thead>
              <tbody>
                {items.map((item) => {
                  const isProtected = protectedIds.includes(item.id)
                  return (
                    <tr key={item.id}>
                      <td><strong>{item.name}</strong></td>
                      <td>{item.size}</td>
                      <td><span className={item.quantity === 0 ? 'quantity-zero' : ''}>{item.quantity}</span></td>
                      <td>
                        <div className="row-actions">
                          <button className="small-button" type="button" onClick={() => startEditing(item)}>Edit</button>
                          <button
                            className="small-button delete-button"
                            type="button"
                            onClick={() => onDelete(item.id)}
                            disabled={isProtected}
                            title={isProtected ? 'This item is used by a family request and cannot be deleted.' : 'Delete item'}
                          >
                            {isProtected ? 'In use' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="demo-label table-note">Inventory is held in local page state for this prototype.</p>
      </section>
    </div>
  )
}

export default InventoryForm