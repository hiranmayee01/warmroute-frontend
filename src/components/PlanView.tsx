import type { Workspace } from '../types'
import { bestDonation } from '../plan'

type Props = {
  workspace: Workspace
  busy: boolean
  onPack: (ids: string[]) => Promise<boolean>
  onReceive: (id: string) => Promise<boolean>
}
function itemLabel(workspace: Workspace, id: string) {
  const item = workspace.inventory.find(i => i.id === id)
  return item ? `${item.name} · ${item.size}` : id
}
function signed(value: number) { return value > 0 ? '+' + value : String(value) }

export function PlanView({ workspace, busy, onPack, onReceive }: Props) {
  const { plan, requests } = workspace
  const best = bestDonation(workspace)
  const ready = requests.filter(r => plan.selectedIds.includes(r.id))
  async function confirmPack(ids: string[]) {
    if (window.confirm(`Confirm ${ids.length} packed kit${ids.length === 1 ? '' : 's'}? Only confirm after physically packing these items.`)) {
      await onPack(ids)
    }
  }
  return <>
    <section className="comparison-panel">
      <div><p className="eyebrow">ALLOCATION ENGINE</p><h2>Make every donated item count</h2><p>Priority kits first, then the largest possible number of complete kits. Earlier requests break ties.</p>
        <div className="comparison-bars">
          <div><span>Arrival-order allocation</span><strong>{plan.fifoIds.length} / {requests.length}</strong><div className="meter"><i style={{width: requests.length ? `${100*plan.fifoIds.length/requests.length}%` : '0%'}} /></div></div>
          <div><span>WarmRoute allocation</span><strong>{plan.complete} / {requests.length}</strong><div className="meter accent"><i style={{width: requests.length ? `${100*plan.complete/requests.length}%` : '0%'}} /></div></div>
        </div>
      </div>
      <div className="comparison-count"><span>Ready to pack</span><strong>{plan.complete}</strong><small>{plan.priorityComplete} priority kits · {requests.length - plan.complete} waiting</small><button disabled={busy || !ready.length} className="primary-button" onClick={() => void confirmPack(ready.map(r => r.id))}>Confirm all {ready.length} kit{ready.length === 1 ? '' : 's'}</button></div>
    </section>
    <div className="plan-columns">
      <section className="panel">
        <div className="panel-heading"><h2>Suggested packing list</h2><span className="count-pill">{ready.length}</span></div>
        {!ready.length && <p className="muted">No complete kits are available with current stock. Review missing items below.</p>}
        {ready.map(request => <article className="family-request-card" key={request.id}>
          <div className="family-request-header"><span className="family-avatar">{request.label.slice(-1)}</span><strong>{request.label}</strong>{request.priority && <span className="priority-tag">Priority</span>}<span className="stock-status available">Ready</span></div>
          <ul className="request-item-list">{request.items.map(item => <li key={item.itemId}><span>{itemLabel(workspace,item.itemId)}</span><strong>× {item.quantity}</strong></li>)}</ul>
          <button className="secondary-button" disabled={busy} onClick={() => void confirmPack([request.id])}>Mark kit packed</button>
        </article>)}
      </section>
      <section className="panel">
        <div className="panel-heading"><h2>Best next donation</h2></div>
        {best ? <div className="donation-hero">
          <span className="eyebrow">RECOMMENDED</span><h3>{itemLabel(workspace,best.itemId)}</h3>
          <div className="donation-change"><strong>{plan.complete}</strong><span>→</span><strong>{best.complete}</strong><small>complete kits</small></div>
          {best.priorityGain > 0 && <p>Priority kits: {plan.priorityComplete} → {best.priorityComplete}.</p>}
          <p>Adding one unit would make this plan possible: {requests.filter(r => best.selectedIds.includes(r.id)).map(r => r.label).join(', ') || 'None'}.</p>
          <button className="primary-button" disabled={busy} onClick={() => { if (window.confirm('Has this item physically arrived? Record one unit in stock?')) void onReceive(best.itemId) }}>Record 1 received</button>
        </div> : <div className="empty-state"><p>{requests.length === 0 ? 'No pending requests.' : plan.waiting.length ? 'No single additional item improves this plan. Use the missing-item lists below to organise a combined donation.' : 'All pending requests can be fulfilled with current stock.'}</p></div>}
        <h3 className="subheading">Compare one extra item</h3>
        <div className="table-scroll"><table className="data-table recommendation-table"><thead><tr><th>Item added</th><th>Kit change</th><th>Priority change</th></tr></thead><tbody>
          {plan.recommendations.map(r => <tr key={r.itemId}><td>{itemLabel(workspace,r.itemId)}</td><td><strong className={r.gain > 0 ? 'positive' : ''}>{signed(r.gain)}</strong></td><td>{signed(r.priorityGain)}</td></tr>)}
        </tbody></table></div>
        <p className="demo-label">Each scenario is recalculated independently. A priority gain can reduce the total count.</p>
      </section>
    </div>
    <section className="panel">
      <div className="panel-heading"><h2>Waiting requests and remaining shortages</h2></div>
      {plan.waiting.length === 0 ? <p className="muted">No unresolved shortages in the suggested plan.</p> : <div className="waiting-grid">{plan.waiting.map(row => {
        const request = requests.find(r => r.id === row.requestId)
        return <article className="family-request-card" key={row.requestId}>
          <div className="family-request-header"><strong>{request?.label}</strong>{request?.priority && <span className="priority-tag">Priority</span>}</div>
          <ul className="request-item-list">{row.missing.map(item => <li key={item.itemId}><span>{itemLabel(workspace,item.itemId)}</span><strong>−{item.quantity}</strong></li>)}</ul>
          <p className="demo-label">Missing after the suggested kits are reserved on paper.</p>
        </article>
      })}</div>}
    </section>
  </>
}
