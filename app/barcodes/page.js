'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import Shell from '@/components/Shell'
import { cache, refreshCache } from '@/lib/offline'
import { draw } from '@/lib/barcode'
import { rs } from '@/lib/util'
import { getSettings } from '@/lib/settings'
export default function Barcodes() {
  const [list, setList] = useState([]), [sel, setSel] = useState({}), [o, setO] = useState({ mart: true, name: true, price: true, shelf: false, size: '50' }), [t, setT] = useState(''), [hit, setHit] = useState(null), [st, setSt] = useState({ name: '' }), [s, setS] = useState('')
  useEffect(() => { setSt(getSettings()); setList(cache()); refreshCache().then(() => setList(cache())); const c = new URLSearchParams(location.search).get('code'); if (c) setSel({ [c]: 10 }) }, [])
  useEffect(() => { document.querySelectorAll('svg[data-code]').forEach(v => draw(v, v.dataset.code)) })
  const picks = list.filter(p => sel[p.barcode] > 0)
  const toggle = p => { const n = { ...sel }; n[p.barcode] ? delete n[p.barcode] : n[p.barcode] = 10; setSel(n) }
  const test = e => { if (e.key !== 'Enter' || !t.trim()) return; setHit(list.find(p => p.barcode === t.trim()) || { none: t.trim() }); setT('') }
  const print = () => { document.body.classList.add('printlabels'); window.print(); document.body.classList.remove('printlabels') }
  const Lab = ({ p }) => <div className="lab" style={{ width: o.size + 'mm' }}>
    {o.mart && <b>{st.name}</b>}{o.name && <div>{p.name}</div>}<svg data-code={p.barcode} />{o.price && <b>{rs(p.price)}</b>}{o.shelf && p.shelf && <div>Shelf: {p.shelf}</div>}</div>
  return <Shell perm="barcode"><h2>Barcodes</h2>
    <div className="card"><b>Scanner test</b> <span className="muted">(plug in the USB scanner, click the box and scan any barcode)</span><br />
      <input placeholder="Scan here..." value={t} onChange={e => setT(e.target.value)} onKeyDown={test} style={{ width: 300 }} />
      {hit && (hit.none ? <b style={{ color: 'red' }}>{hit.none}: not found - <Link href={'/products?code=' + hit.none}>create this product</Link></b>
        : <b style={{ color: 'green' }}>✔ {hit.name} - {rs(hit.price)} - Stock {hit.stock}</b>)}</div>
    <div className="card"><b>Label options</b><br />
      {[['mart', 'Mart name'], ['name', 'Product name'], ['price', 'Price'], ['shelf', 'Shelf code']].map(([k, l]) => <label key={k} style={{ marginRight: 14 }}><input type="checkbox" checked={o[k]} onChange={e => setO({ ...o, [k]: e.target.checked })} />{l}</label>)}
      Size: <select value={o.size} onChange={e => setO({ ...o, size: e.target.value })}><option value="38">Small (38mm)</option><option value="50">Medium (50mm)</option><option value="70">Large (70mm)</option></select>
      <button disabled={!picks.length} onClick={print}>🖨 Print / Save as PDF</button>
      {picks.length > 0 && <div className="prev" style={{ marginTop: 12 }}>{picks.slice(0, 6).map(p => <Lab key={p.barcode} p={p} />)}</div>}</div>
    <div className="card"><input placeholder="Search products..." value={s} onChange={e => setS(e.target.value)} />
      <table className="wide"><thead><tr><th></th><th>Barcode</th><th>Name</th><th>Price</th><th>Labels</th></tr></thead><tbody>
        {list.filter(p => (p.name + p.barcode).toLowerCase().includes(s.toLowerCase())).map(p => <tr key={p.id}>
          <td><input type="checkbox" checked={!!sel[p.barcode]} onChange={() => toggle(p)} /></td><td>{p.barcode}</td><td>{p.name}</td><td>{rs(p.price)}</td>
          <td>{sel[p.barcode] ? <input className="sm" type="number" min="1" style={{ width: 70 }} value={sel[p.barcode]} onChange={e => setSel({ ...sel, [p.barcode]: Math.max(1, +e.target.value || 1) })} /> : ''}</td></tr>)}
      </tbody></table></div>
    <div className="labels">{picks.flatMap(p => Array.from({ length: sel[p.barcode] }, (_, i) => <Lab key={p.barcode + i} p={p} />))}</div>
  </Shell>
}
