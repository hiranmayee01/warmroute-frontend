import type { PackedKit } from '../types'

function csvCell(value: string | number) {
  const text = String(value)
  // Avoid spreadsheet formulas when volunteer-entered labels begin with special characters.
  const safe = /^[=+\-@\t\r]/.test(text) ? "'" + text : text
  return '"' + safe.replaceAll('"', '""') + '"'
}
function exportHistory(packed: PackedKit[]) {
  const rows: (string | number)[][] = [['Family', 'Priority', 'Packed time (UTC)', 'Item', 'Size', 'Quantity']]
  for (const kit of packed) for (const item of kit.items) rows.push([kit.label,kit.priority?'Yes':'No',kit.packedAt,item.name,item.size,item.quantity])
  const url = URL.createObjectURL(new Blob([rows.map(row => row.map(csvCell).join(',')).join('\r\n')], {type:'text/csv;charset=utf-8'}))
  const link = document.createElement('a')
  link.href=url; link.download='warmroute-packing-history.csv'; link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export default function History({ packed }: { packed: PackedKit[] }) {
  return <section className="panel">
    <div className="panel-heading"><div><h2>Confirmed packing history</h2><p className="muted">These kits have been confirmed by the coordinator. The stock has already been deducted.</p></div><button className="secondary-button" disabled={!packed.length} onClick={() => exportHistory(packed)}>Export CSV</button></div>
    {packed.length === 0 ? <div className="empty-state"><p>Confirmed kits will appear here after you pack them.</p></div> : <div className="waiting-grid">{[...packed].reverse().map((kit,i) => <article className="family-request-card" key={kit.id + kit.packedAt+i}>
      <div className="family-request-header"><strong>{kit.label}</strong><span className="stock-status available">Packed</span></div>
      <p className="demo-label">{new Date(kit.packedAt).toLocaleString()}</p>
      <ul className="request-item-list">{kit.items.map(item => <li key={item.name+item.size}><span>{item.name} · {item.size}</span><strong>× {item.quantity}</strong></li>)}</ul>
    </article>)}</div>}
  </section>
}
