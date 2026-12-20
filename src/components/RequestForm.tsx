import { useState, type FormEvent } from 'react'
import type { FamilyRequest, InventoryItem } from '../types'

type RequestFormProps = {
  requests: FamilyRequest[]
  inventory: InventoryItem[]
  busy: boolean
  onAdd: (request: Omit<FamilyRequest, 'id'>) => Promise<boolean>
  onUpdate: (id: string, request: Omit<FamilyRequest, 'id'>) => Promise<boolean>
  onDelete: (id: string) => Promise<boolean>
}

function RequestForm({
  requests,
  inventory,
  busy,
  onAdd,
  onUpdate,
  onDelete,
}: RequestFormProps) {
  const [label, setLabel] = useState('')
  const [priority, setPriority] = useState(false)
  const [selectedItemId, setSelectedItemId] = useState('')
  const [itemQuantity, setItemQuantity] = useState('1')
  const [requestedItems, setRequestedItems] = useState<{ itemId: string; quantity: number }[]>([])
  const [editingId, setEditingId] = useState<string | null>(null)
  const [error, setError] = useState('')

  const availableInventory = inventory.filter(
    (item) => !requestedItems.some((requested) => requested.itemId === item.id),
  )

  function resetForm() {
    setLabel('')
    setPriority(false)
    setSelectedItemId('')
    setItemQuantity('1')
    setRequestedItems([])
    setEditingId(null)
    setError('')
  }

  function addItemToRequest() {
    const parsedQuantity = Number(itemQuantity)
    if (!selectedItemId) {
      setError('Choose an item from inventory first.')
      return
    }
    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1 || parsedQuantity > 10000) {
      setError('Each requested quantity must be a whole number from 1 to 10,000.')
      return
    }
    setRequestedItems((current) => [...current, { itemId: selectedItemId, quantity: parsedQuantity }])
    setSelectedItemId('')
    setItemQuantity('1')
    setError('')
  }

  function removeItemFromRequest(itemId: string) {
    setRequestedItems((current) => current.filter((item) => item.itemId !== itemId))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedLabel = label.trim()

    if (!trimmedLabel) {
      setError('Enter an anonymous family label, such as Family A.')
      return
    }
    if (requestedItems.length === 0) {
      setError('Add at least one clothing item to this request.')
      return
    }
    if (editingId && requests.some((request) => request.id !== editingId && request.label.toLowerCase() === trimmedLabel.toLowerCase())) {
      setError('That family label is already in use. Please choose another.')
      return
    }
    if (!editingId && requests.some((request) => request.label.toLowerCase() === trimmedLabel.toLowerCase())) {
      setError('That family label is already in use. Please choose another.')
      return
    }

    const details = { label: trimmedLabel, priority, items: requestedItems }
    const success = editingId ? await onUpdate(editingId, details) : await onAdd(details)
    if (success) resetForm()
  }

  function startEditing(request: FamilyRequest) {
    setLabel(request.label)
    setPriority(request.priority)
    setRequestedItems(request.items)
    setSelectedItemId('')
    setItemQuantity('1')
    setEditingId(request.id)
    setError('')
  }

  function itemName(itemId: string) {
    const item = inventory.find((item) => item.id === itemId)
    return item ? `${item.name} · ${item.size}` : 'Inventory item unavailable'
  }

  const atLimit = requests.length >= 12 && !editingId

  return (
    <div className="request-layout">
      <section className="panel form-panel" aria-labelledby="request-form-title">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">FAMILY NEEDS</p>
            <h2 id="request-form-title">{editingId ? 'Edit request' : 'Add a family request'}</h2>
          </div>
          <span className="form-badge">Anonymous labels</span>
        </div>

        {atLimit ? (
          <div className="limit-message" role="status">
            <strong>You’ve reached the 12 request limit.</strong>
            <p>Complete or remove a request before adding another.</p>
          </div>
        ) : (
          <form className="record-form" onSubmit={handleSubmit} noValidate>
            <label className="field">
              <span>Family name or ID</span>
              <input maxLength={80} value={label} onChange={(event) => setLabel(event.target.value)} placeholder="For example, Family E" autoComplete="off" />
              <small>Use an anonymous label. Don’t enter personal details.</small>
            </label>

            <label className="priority-check">
              <input type="checkbox" checked={priority} onChange={(event) => setPriority(event.target.checked)} />
              <span><strong>Priority request</strong><small>The planner fulfils priority kits before maximising total kits.</small></span>
            </label>

            <div className="field">
              <span>Clothing items needed</span>
              {inventory.length === 0 ? (
                <p className="inline-hint">Add inventory items before creating a family request.</p>
              ) : availableInventory.length === 0 ? (
                <p className="inline-hint">Each inventory item is already listed. Remove one to change it.</p>
              ) : (
                <div className="item-picker">
                  <select aria-label="Choose an inventory item" value={selectedItemId} onChange={(event) => setSelectedItemId(event.target.value)}>
                    <option value="">Choose an item</option>
                    {availableInventory.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.size}</option>)}
                  </select>
                  <input aria-label="Requested quantity" type="number" min="1" step="1" value={itemQuantity} onChange={(event) => setItemQuantity(event.target.value)} />
                  <button className="secondary-button" type="button" onClick={addItemToRequest}>Add item</button>
                </div>
              )}
              {requestedItems.length > 0 && (
                <ul className="chosen-items">
                  {requestedItems.map((item) => (
                    <li key={item.itemId}>
                      <span>{itemName(item.itemId)} <strong>× {item.quantity}</strong></span>
                      <button type="button" className="remove-item-button" onClick={() => removeItemFromRequest(item.itemId)} aria-label={`Remove ${itemName(item.itemId)}`}>Remove</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {error && <p className="form-error" role="alert">{error}</p>}

            <div className="form-actions">
              <button className="primary-button" type="submit" disabled={busy}>{editingId ? 'Save request' : 'Add family request'}</button>
              {editingId && <button className="secondary-button" type="button" onClick={resetForm}>Cancel</button>}
            </div>
          </form>
        )}
      </section>

      <section className="panel table-panel" aria-labelledby="request-list-title">
        <div className="panel-heading">
          <div><p className="eyebrow">PENDING FAMILIES</p><h2 id="request-list-title">Family requests <span className="count-pill">{requests.length} / 12</span></h2></div>
          
        </div>

        {requests.length === 0 ? (
          <div className="empty-state"><span className="placeholder-icon" aria-hidden="true">♡</span><p>No family requests yet. Add an anonymous request when you’re ready.</p></div>
        ) : (
          <div className="request-cards">
            {requests.slice(0, 12).map((request) => (
              <article className="family-request-card" key={request.id}>
                <div className="family-request-header">
                  <span className="family-avatar">{request.label.slice(-1).toUpperCase()}</span>
                  <div className="request-name"><strong>{request.label}</strong><small>{request.items.length} clothing {request.items.length === 1 ? 'item' : 'items'}</small></div>
                  {request.priority && <span className="priority-tag">Priority</span>}
                </div>
                <ul className="request-item-list">
                  {request.items.map((item) => (
                    <li key={item.itemId}><span>{itemName(item.itemId)}</span><strong>× {item.quantity}</strong></li>
                  ))}
                </ul>
                <div className="row-actions">
                  <button type="button" className="small-button" disabled={busy} onClick={() => startEditing(request)}>Edit</button>
                  <button type="button" className="small-button delete-button" disabled={busy} onClick={() => { if (window.confirm("Delete this pending request?")) void onDelete(request.id) }}>Delete</button>
                </div>
              </article>
            ))}
          </div>
        )}
        <p className="demo-label table-note">Use anonymous labels. Completed requests are saved in Packing history.</p>
      </section>
    </div>
  )
}

export default RequestForm