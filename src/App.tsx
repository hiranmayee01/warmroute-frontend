import { useMemo, useState } from 'react'
import InventoryForm from './components/InventoryForm'
import RequestForm from './components/RequestForm'
import { demoInventory, demoRequests } from './data/demo'
import type { FamilyRequest, InventoryItem } from './types'
import './App.css'

type Page = 'Overview' | 'Inventory' | 'Family Requirements'

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function App() {
  const [page, setPage] = useState<Page>('Overview')
  const [inventory, setInventory] = useState<InventoryItem[]>(demoInventory)
  const [requests, setRequests] = useState<FamilyRequest[]>(demoRequests)

  const protectedIds = useMemo(
    () => requests.flatMap((request) => request.items.map((item) => item.itemId)),
    [requests],
  )

  function addInventory(item: Omit<InventoryItem, 'id'>) {
    setInventory((current) => [...current, { ...item, id: makeId() }])
  }

  function updateInventory(id: string, details: Omit<InventoryItem, 'id'>) {
    setInventory((current) => current.map((item) => item.id === id ? { ...item, ...details } : item))
  }

  function deleteInventory(id: string) {
    if (protectedIds.includes(id)) return
    setInventory((current) => current.filter((item) => item.id !== id))
  }

  function addRequest(request: Omit<FamilyRequest, 'id'>) {
    if (requests.length >= 12) return
    setRequests((current) => [...current, { ...request, id: makeId() }])
  }

  function updateRequest(id: string, details: Omit<FamilyRequest, 'id'>) {
    setRequests((current) => current.map((request) => request.id === id ? { ...details, id } : request))
  }

  function deleteRequest(id: string) {
    setRequests((current) => current.filter((request) => request.id !== id))
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#overview" onClick={(event) => { event.preventDefault(); setPage('Overview') }}>
          <span className="brand-mark" aria-hidden="true">W</span>
          <span><strong>WarmRoute</strong><small>WINTER RELIEF, BETTER ROUTED</small></span>
        </a>

        <p className="nav-heading">WORKSPACE</p>
        <nav aria-label="Main navigation" className="main-nav">
          {(['Overview', 'Inventory', 'Family Requirements'] as Page[]).map((item) => (
            <button
              className={page === item ? 'nav-link active' : 'nav-link'}
              key={item}
              onClick={() => setPage(item)}
              aria-current={page === item ? 'page' : undefined}
            >
              <span className="nav-symbol" aria-hidden="true">{item === 'Overview' ? '⌂' : item === 'Inventory' ? '▤' : '♡'}</span>
              {item}
            </button>
          ))}
        </nav>

        <div className="sidebar-note">
          <span className="note-icon" aria-hidden="true">✦</span>
          <strong>Small acts, warmer winters.</strong>
          <p>Every thoughtful match helps a family feel cared for.</p>
        </div>

        <div className="profile">
          <div className="avatar" aria-hidden="true">TR</div>
          <span><strong>The Rising Stars</strong><small>NGO volunteer team</small></span>
          <span className="profile-menu" aria-hidden="true">···</span>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> {page}</div>
          <div className="topbar-right">
            <span className="season-tag"><span aria-hidden="true">✳</span> Winter season 2026</span>
            <button className="help-button" type="button" aria-label="Help">?</button>
          </div>
        </header>

        <div className="page-content">
          <div className="welcome-row">
            <div>
              <p className="eyebrow">THURSDAY, DECEMBER 17, 2026 <span>•</span> WINTER RELIEF</p>
              <h1>{page === 'Overview' ? 'A little warmth goes a long way.' : page}</h1>
              <p className="page-intro">
                {page === 'Overview'
                  ? 'A clear view of what’s available, what families need, and where kindness can go next.'
                  : page === 'Inventory'
                    ? 'Keep donated clothing organised so every item can find the right home.'
                    : 'Record each family’s needs with care and keep every request easy to follow.'}
              </p>
            </div>
            <div className="weather-card">
              <span className="weather-icon" aria-hidden="true">☼</span>
              <span><strong>Ready to make a difference?</strong><small>Your team’s winter dashboard</small></span>
            </div>
          </div>

          {page === 'Overview' ? (
            <>
              <section className="stats-grid" aria-label="Overview summary">
                <article className="stat-card">
                  <div className="stat-top"><span>Items in inventory</span><span className="stat-icon green">▤</span></div>
                  <strong className="stat-number">{inventory.reduce((sum, item) => sum + item.quantity, 0)}</strong>
                  <span className="stat-caption"><b>Across {inventory.length} item types</b> · sample data</span>
                </article>
                <article className="stat-card">
                  <div className="stat-top"><span>Families waiting</span><span className="stat-icon peach">♡</span></div>
                  <strong className="stat-number">{requests.length}</strong>
                  <span className="stat-caption"><b>Pending requests</b> · sample data</span>
                </article>
                <article className="stat-card">
                  <div className="stat-top"><span>Priority requests</span><span className="stat-icon amber">✦</span></div>
                  <strong className="stat-number">{requests.filter((request) => request.priority).length}</strong>
                  <span className="stat-caption"><b>Ready for review</b> · sample data</span>
                </article>
              </section>

              <section className="content-grid">
                <article className="panel inventory-preview">
                  <div className="panel-heading">
                    <div><p className="eyebrow">DONATION STOCK</p><h2>Inventory snapshot</h2></div>
                    <button className="text-button" onClick={() => setPage('Inventory')}>View inventory <span aria-hidden="true">→</span></button>
                  </div>
                  <div className="stock-list">
                    {inventory.slice(0, 4).map((item) => (
                      <div className="stock-row" key={item.id}>
                        <span className={`item-avatar ${item.quantity === 0 ? 'empty' : item.name.toLowerCase().includes('blanket') ? 'blanket' : 'sweater'}`} aria-hidden="true">{item.name.toLowerCase().includes('blanket') ? '▱' : '⌑'}</span>
                        <span className="stock-name"><strong>{item.name}</strong><small>{item.size}</small></span>
                        <span className="stock-count">{item.quantity} <small>available</small></span>
                        <span className={`stock-status ${item.quantity === 0 ? 'needed' : 'available'}`}>{item.quantity === 0 ? 'Needed' : 'Available'}</span>
                      </div>
                    ))}
                  </div>
                </article>

                <article className="panel next-step-panel">
                  <div className="panel-heading"><div><p className="eyebrow">A GOOD NEXT STEP</p><h2>Help complete a request</h2></div><span className="sparkle" aria-hidden="true">✦</span></div>
                  <p className="recommendation-copy">A large sweater could help meet a family’s need. Add one to inventory when it arrives.</p>
                  <div className="need-callout"><span className="need-icon">⌑</span><span><strong>Large sweater</strong><small>Requested by Family D</small></span><span className="need-count">0 <small>in stock</small></span></div>
                  <button className="primary-button full-button" onClick={() => setPage('Inventory')}><span aria-hidden="true">＋</span> Go to inventory</button>
                  <p className="demo-label">Sample data · no live allocation</p>
                </article>
              </section>

              <section className="bottom-grid">
                <article className="panel requests-panel">
                  <div className="panel-heading"><div><p className="eyebrow">FAMILY NEEDS</p><h2>Requests to review</h2></div><button className="text-button" onClick={() => setPage('Family Requirements')}>All requests <span aria-hidden="true">→</span></button></div>
                  <div className="request-list">
                    {requests.slice(0, 4).map((request) => (
                      <div className="request-row" key={request.id}>
                        <span className="family-avatar">{request.label.slice(-1).toUpperCase()}</span>
                        <span className="request-name"><strong>{request.label}</strong><small>{request.items.length} items requested</small></span>
                        {request.priority ? <span className="priority-tag">Priority</span> : <span className="request-state">Pending</span>}
                        <span className="request-arrow" aria-hidden="true">→</span>
                      </div>
                    ))}
                  </div>
                  <p className="demo-label">Names are anonymous sample labels for demonstration.</p>
                </article>

                <article className="quote-panel">
                  <span className="quote-mark" aria-hidden="true">“</span>
                  <p className="quote-text">When we listen closely to what families need, every donation can carry a little more warmth.</p>
                  <div className="quote-divider"></div>
                  <span className="quote-credit"><strong>WarmRoute promise</strong><small>Thoughtful giving, thoughtfully routed.</small></span>
                  <span className="quote-decoration" aria-hidden="true">✳</span>
                </article>
              </section>
            </>
          ) : page === 'Inventory' ? (
            <InventoryForm items={inventory} onAdd={addInventory} onUpdate={updateInventory} onDelete={deleteInventory} protectedIds={protectedIds} />
          ) : (
            <RequestForm requests={requests} inventory={inventory} onAdd={addRequest} onUpdate={updateRequest} onDelete={deleteRequest} />
          )}

          <footer className="page-footer"><span>WarmRoute <span>·</span> The Rising Stars</span><span>Organising kindness for colder days <span aria-hidden="true">✦</span></span></footer>
        </div>
      </main>
    </div>
  )
}

export default App