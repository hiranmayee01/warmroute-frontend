import { useEffect, useRef, useState } from 'react'
import InventoryForm from './components/InventoryForm'
import RequestForm from './components/RequestForm'
import { PlanView } from './components/PlanView'
import { bestDonation } from './plan'
import History from './components/History'
import { api, storageName, WorkspaceError } from './api'
import type { FamilyRequest, InventoryItem, Workspace } from './types'
import './App.css'

const pages = ['Overview', 'Inventory', 'Family Requirements', 'Packing Plan', 'Packing History'] as const
type Page = typeof pages[number]
const symbols = ['⌂', '▤', '♡', '▦', '✓']

function App() {
  const [page, setCurrentPage] = useState<Page>('Overview')
  function setPage(next: Page) { setCurrentPage(next); window.scrollTo({ top: 0, behavior: 'instant' }); }
  const [workspace, setWorkspace] = useState<Workspace | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [storage, setStorage] = useState('')
  const [help, setHelp] = useState(false)
  const locked = useRef(false)

  async function refresh() {
    if (locked.current) return
    locked.current = true
    setBusy(true)
    setError('')
    try {
      const result = await api('workspace')
      setWorkspace(result)
      try { setStorage(await storageName()) } catch { setStorage('') }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load workspace.')
    } finally {
      setBusy(false)
      locked.current = false
    }
  }
  useEffect(() => {
    let active = true
    api('workspace').then(result => {
      if (active) setWorkspace(result)
      return storageName()
    }).then(name => {
      if (active) setStorage(name)
    }).catch(err => {
      if (active) setError(err instanceof Error ? err.message : 'Unable to load workspace.')
    })
    return () => { active = false }
  }, [])

  async function mutate(path: string, body: object, message: string, method = 'POST') {
    if (!workspace || locked.current) return false
    locked.current = true
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const updated = await api(path, method, { version: workspace.version, ...body })
      setWorkspace(updated)
      setNotice(message)
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The change could not be saved.')
      if (err instanceof WorkspaceError && err.status === 409) {
        try { setWorkspace(await api('workspace')) } catch { /* Refresh remains available. */ }
      }
      return false
    } finally {
      locked.current = false
      setBusy(false)
    }
  }

  if (!workspace) return <main className="loading-screen">
    <span className="brand-mark">W</span><h1>WarmRoute</h1><p>{error || 'Connecting to your workspace…'}</p>
    {error && <button className="primary-button" disabled={busy} onClick={() => void refresh()}>Retry connection</button>}
  </main>

  const { inventory, requests, plan, packed } = workspace
  const protectedIds = requests.flatMap(request => request.items.map(item => item.itemId))
  const best = bestDonation(workspace)
  const nextItem = inventory.find(item => item.id === best?.itemId)
  const totals = [
    {label:'Items available',value:inventory.reduce((sum,item)=>sum+item.quantity,0),symbol:'▤',style:'green',hint:`${inventory.length} item types`},
    {label:'Pending families',value:requests.length,symbol:'♡',style:'peach',hint:`${requests.filter(r=>r.priority).length} priority requests`},
    {label:'Ready to pack',value:plan.complete,symbol:'▦',style:'amber',hint:`${requests.length-plan.complete} still waiting`},
    {label:'Confirmed packed',value:packed.length,symbol:'✓',style:'green',hint:'Recorded in packing history'},
  ]
  const descriptions: Record<Page,string> = {
    Overview:'Track donations, find complete winter kits, and see what to collect next.',
    Inventory:'Record usable donated items by size and quantity.',
    'Family Requirements':'Add anonymous family requests, including items that are out of stock.',
    'Packing Plan':'Review the allocation and compare which additional donation would help.',
    'Packing History':'Review and export confirmed winter kits.',
  }

  const save = (nextInventory: InventoryItem[], nextRequests: FamilyRequest[]) =>
    mutate('workspace', { inventory: nextInventory, requests: nextRequests }, 'Workspace saved.', 'PUT')
  const addInventory = (item: Omit<InventoryItem,'id'>) => save([...inventory,{...item,id:crypto.randomUUID()}],requests)
  const updateInventory = (id: string,item: Omit<InventoryItem,'id'>) => save(inventory.map(i=>i.id===id?{...item,id}:i),requests)
  const deleteInventory = (id: string) => save(inventory.filter(i=>i.id!==id),requests)
  const addRequest = (request: Omit<FamilyRequest,'id'>) => save(inventory,[...requests,{...request,id:crypto.randomUUID()}])
  const updateRequest = (id: string,request: Omit<FamilyRequest,'id'>) => save(inventory,requests.map(r=>r.id===id?{...request,id}:r))
  const deleteRequest = (id: string) => save(inventory,requests.filter(r=>r.id!==id))
  const pack = (ids: string[]) => mutate('pack',{requestIds:ids},`${ids.length} kit${ids.length===1?'':'s'} confirmed and stock updated.`)
  const receive = (id: string) => mutate('receive',{itemId:id,quantity:1},'Donation recorded. Packing plan recalculated.')

  async function reset(mode: 'demo'|'empty') {
    if (window.confirm('Replace the current workspace, including its packing history? Export any records you need first.')) {
      if (await mutate('reset',{mode},mode==='demo'?'Sample workspace restored.':'Empty workspace created.')) setPage('Overview')
    }
  }
  async function copyAppeal() {
    const message = best && nextItem
      ? `WarmRoute donation request: 1 × ${nextItem.name} (${nextItem.size}). With the current stock, this changes the number of complete kits from ${plan.complete} to ${best.complete}, and priority kits from ${plan.priorityComplete} to ${best.priorityComplete}. Please contact the collection coordinator before donating.`
      : 'WarmRoute: please contact the collection coordinator for the current donation needs.'
    try { await navigator.clipboard.writeText(message); setNotice('Donation request copied.') }
    catch { setError('Clipboard is unavailable. Select and copy the donation recommendation instead.') }
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#overview" onClick={event=>{event.preventDefault();setPage('Overview')}}>
        <span className="brand-mark">W</span><span><strong>WarmRoute</strong><small>WINTER RELIEF</small></span>
      </a>
      <nav className="main-nav" aria-label="Main navigation">{pages.map((item,index)=>
        <button key={item} onClick={()=>setPage(item)} className={page===item?'nav-link active':'nav-link'} aria-current={page===item?'page':undefined}><span className="nav-symbol" aria-hidden="true">{symbols[index]}</span>{item}</button>
      )}</nav>
      <div className="sidebar-note">
        <strong>{workspace.mode==='demo'?'Illustrative collection':'Collection workspace'}</strong>
        <p>{workspace.mode==='demo'?'Explore with fictional family requests.':'Use anonymous labels and actual stock counts.'}</p>
        <button disabled={busy} className="secondary-button workspace-button" onClick={()=>void reset(workspace.mode==='demo'?'empty':'demo')}>{workspace.mode==='demo'?'Start empty workspace':'Load demo workspace'}</button>
        {workspace.mode==='demo' && <button className="text-button" disabled={busy} onClick={()=>void reset('demo')}>Reset sample</button>}
      </div>
      <div className="profile"><div className="avatar">RS</div><span><strong>The Rising Stars</strong><small>AWS Winter Hacks 2026</small></span></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> {page}</div><div className="topbar-right"><span className="connection-tag"><i/> {storage==='dynamodb'?'AWS connected':storage==='aws-chalice'?'AWS Chalice · local':storage==='sqlite'?'Local API connected':'API connected'}</span><button className="small-button" disabled={busy} onClick={()=>void refresh()}>Refresh</button><button className="help-button" aria-label="Help" onClick={()=>setHelp(!help)}>?</button></div></header>
      <div className="page-content">
        <div className="welcome-row"><div><p className="eyebrow">{workspace.mode==='demo'?'SAMPLE COLLECTION':'WINTER COLLECTION'}</p><h1>{page==='Overview'?'Winter relief dashboard':page}</h1><p className="page-intro">{descriptions[page]}</p></div>{page==='Overview'&&<button className="primary-button" onClick={()=>setPage('Packing Plan')}>Review packing plan →</button>}</div>
        <div className="mobile-workspace"><button className="small-button" disabled={busy} onClick={()=>void reset(workspace.mode==='demo'?'empty':'demo')}>{workspace.mode==='demo'?'Start empty':'Load demo'}</button>{workspace.mode==='demo'&&<button className="small-button" disabled={busy} onClick={()=>void reset('demo')}>Reset sample</button>}<button className="small-button" onClick={()=>setHelp(!help)}>Help</button></div>
        {help&&<section className="panel help-panel"><div className="panel-heading"><h2>How to use WarmRoute</h2><button className="small-button" onClick={()=>setHelp(false)}>Close</button></div><ol><li>Record inventory and sizes, using zero for missing items.</li><li>Enter anonymous family requests. Flag urgent kits using the priority checkbox.</li><li>Review the packing plan and donation comparisons. Confirm only after physically packing a kit.</li><li>Review completed kits and export the history. Your workspace is accessible from this browser.</li></ol></section>}
        {error&&<div className="status-banner error-banner" role="alert">{error}<button className="small-button" disabled={busy} onClick={()=>void refresh()}>Reload</button></div>}
        {notice&&<div className="status-banner" role="status">{notice}<button className="text-button" aria-label="Dismiss notification" onClick={()=>setNotice('')}>×</button></div>}
        {busy&&<div className="saving-line" role="status">Saving or loading workspace…</div>}
        <div key={page} className="page-body">
        {page==='Overview' ? <>
          <section className="stats-grid upgraded-stats" aria-label="Overview summary">{totals.map(stat=><article className="stat-card" key={stat.label}><div className="stat-top"><span>{stat.label}</span><span className={`stat-icon ${stat.style}`}>{stat.symbol}</span></div><strong className="stat-number">{stat.value}</strong><span className="stat-caption">{stat.hint}</span></article>)}</section>
          <section className="impact-hero">
            <div><p className="eyebrow">DONATION INTELLIGENCE</p><h2>{nextItem ? `One ${nextItem.size==='All sizes'?'':nextItem.size.toLowerCase()+' '}${nextItem.name.toLowerCase()} could change the plan.` : 'See what the collection still needs.'}</h2><p>{best?`WarmRoute compares every requested item against the current stock. ${best.priorityGain>0?'This item improves priority fulfilment.':'This item completes an additional kit.'}`:'Review available kits, waiting requests and their exact shortages.'}</p>
              <button className="hero-button" onClick={()=>setPage('Packing Plan')}>Explore allocation →</button>{best&&<button className="hero-link" onClick={()=>void copyAppeal()}>Copy donation appeal</button>}
            </div>
            <div className="hero-metric"><span>COMPLETE KITS {best?'WITH ONE MORE ITEM':'NOW'}</span><div><strong>{plan.complete}</strong>{best&&<><span>→</span><strong className="hero-gain">{best.complete}</strong></>}</div><p>{best?`${nextItem?.name} · ${nextItem?.size} · 1 unit`:`${requests.length} pending requests`}</p>{best&&best.priorityGain>0&&<p>Priority kits {plan.priorityComplete} → {best.priorityComplete}</p>}</div>
          </section>
          <section className="content-grid">
            <article className="panel inventory-preview"><div className="panel-heading"><h2>Inventory snapshot</h2><button className="text-button" onClick={()=>setPage('Inventory')}>View inventory →</button></div>
              {inventory.length===0?<p className="muted">Start by adding donations.</p>:<div className="stock-list">{inventory.slice(0,5).map(item=><div className="stock-row" key={item.id}><span className={`item-avatar ${item.quantity===0?'empty':item.name.toLowerCase().includes('blanket')?'blanket':'sweater'}`}>{item.name.toLowerCase().includes('blanket')?'▱':'⌑'}</span><span className="stock-name"><strong>{item.name}</strong><small>{item.size}</small></span><span className="stock-count">{item.quantity}<small> available</small></span><span className={`stock-status ${item.quantity===0?'needed':'available'}`}>{item.quantity===0?'Out of stock':'Available'}</span></div>)}</div>}
            </article>
            <article className="panel requests-panel"><div className="panel-heading"><h2>Family requests</h2><button className="text-button" onClick={()=>setPage('Family Requirements')}>All requests →</button></div>
              {requests.length===0?<p className="muted">No pending requests. Add a family request.</p>:<div className="request-list">{requests.slice(0,5).map(request=><div className="request-row" key={request.id}><span className="family-avatar">{request.label.slice(-1)}</span><span className="request-name"><strong>{request.label}</strong><small>{request.items.length} item types{request.priority?' · Priority':''}</small></span><span className={`stock-status ${plan.selectedIds.includes(request.id)?'available':'needed'}`}>{plan.selectedIds.includes(request.id)?'Ready':'Waiting'}</span></div>)}</div>}
            </article>
          </section>
        </> : page==='Inventory' ? <InventoryForm items={inventory} protectedIds={protectedIds} busy={busy} onAdd={addInventory} onUpdate={updateInventory} onDelete={deleteInventory}/> :
        page==='Family Requirements' ? <RequestForm requests={requests} inventory={inventory} busy={busy} onAdd={addRequest} onUpdate={updateRequest} onDelete={deleteRequest}/> :
        page==='Packing Plan' ? <PlanView workspace={workspace} busy={busy} onPack={pack} onReceive={receive}/> : <History packed={packed}/>}
        </div>
        <footer className="page-footer"><span>WarmRoute · The Rising Stars</span><span>{workspace.mode==='demo'?'Illustrative data · no real-world impact claimed':'Collection workspace'} · Revision {workspace.version}</span></footer>
      </div>
    </main>
  </div>
}

export default App
