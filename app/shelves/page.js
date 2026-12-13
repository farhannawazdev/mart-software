'use client'
import { useEffect, useState } from 'react'
import Shell from '@/components/Shell'
import { cache, refreshCache } from '@/lib/offline'
import { rs } from '@/lib/util'
export default function Shelves() {
  const [list, setList] = useState([]), [q, setQ] = useState(''), [view, setView] = useState('shelf'), [open, setOpen] = useState({})
  useEffect(() => { setList(cache()); refreshCache().then(() => setList(cache())) }, [])
  const shelfOf = p => (p.shelf || '').trim().toUpperCase() || 'NO SHELF'
  const catOf = p => (p.category || '').trim() || 'No category'
  const found = list.filter(p => !q || (p.name + ' ' + (p.category || '') + ' ' + (p.shelf || '') + ' ' + p.barcode).toLowerCase().includes(q.toLowerCase()))
  const by = view === 'shelf' ? shelfOf : catOf, other = view === 'shelf' ? catOf : shelfOf
  const g = {}; found.forEach(p => { (g[by(p)] ??= []).push(p) })
  const groups = Object.entries(g).sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
  const shelves = new Set(list.map(shelfOf)); shelves.delete('NO SHELF')
  const noShelf = list.filter(p => shelfOf(p) === 'NO SHELF').length
  return <Shell perm="shelves"><h2>Shelves</h2>
    <div className="grid">
      <div className="card">Shelves in use<div className="big">{shelves.size}</div></div>
      <div className="card">Products<div className="big">{list.length}</div></div>
      <div className="card">Products without a shelf<div className="big">{noShelf}</div><span className="muted">Set the shelf code on the Products page</span></div>
    </div>
    <div className="card"><input placeholder="Search a shelf, category or product..." value={q} onChange={e => setQ(e.target.value)} style={{ width: 320 }} />
      <span className={'chip' + (view === 'shelf' ? ' on' : '')} onClick={() => setView('shelf')}>By shelf</span>
      <span className={'chip' + (view === 'category' ? ' on' : '')} onClick={() => setView('category')}>By category (where is it?)</span></div>
    {groups.map(([k, items]) => {
      const sub = {}; items.forEach(p => { const s = other(p); sub[s] = (sub[s] || 0) + 1 })
      return <div className="card" key={k}>
        <div style={{ cursor: 'pointer' }} onClick={() => setOpen({ ...open, [k]: !open[k] })}>
          <span className="big">{view === 'shelf' ? 'Shelf ' : ''}{k}</span> <span className="muted">{items.length} products • {items.reduce((a, p) => a + p.stock, 0)} units in stock • {open[k] ? '▲ hide' : '▼ show products'}</span>
          <div style={{ marginTop: 6 }}><span className="muted">{view === 'shelf' ? 'Product types here: ' : 'Found on shelves: '}</span>
            {Object.entries(sub).map(([s, n]) => <span key={s} className="chip on" style={{ cursor: 'default' }}>{s} ({n})</span>)}</div></div>
        {open[k] && <table className="wide" style={{ marginTop: 8 }}><thead><tr><th></th><th>Product</th><th>{view === 'shelf' ? 'Category' : 'Shelf'}</th><th>Barcode</th><th>Price</th><th>Stock</th></tr></thead><tbody>
          {items.map(p => <tr key={p.id}><td>{p.image ? <img className="thumb" src={p.image} alt="" /> : <span className="thumb">{p.name[0]}</span>}</td>
            <td>{p.name}</td><td>{view === 'shelf' ? catOf(p) : shelfOf(p)}</td><td>{p.barcode}</td><td>{rs(p.price)}</td>
            <td style={{ color: p.stock <= p.low_stock ? 'red' : '', fontWeight: 700 }}>{p.stock}</td></tr>)}</tbody></table>}
      </div>
    })}
    {!groups.length && <p className="muted">No products found.</p>}
  </Shell>
}
