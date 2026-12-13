'use client'
import { useEffect, useRef, useState } from 'react'
import Shell from '@/components/Shell'
import ReceiptModal from '@/components/ReceiptModal'
import { sb } from '@/lib/supabase'
import { rs, hint } from '@/lib/util'
import { cache, refreshCache, adjustCache, saleLocal, lowCheck, uid } from '@/lib/offline'
export default function POS() {
  const [list, setList] = useState([]), [q, setQ] = useState(''), [cat, setCat] = useState(''), [cart, setCart] = useState([]), [disc, setDisc] = useState(0), [msg, setMsg] = useState(''), [rid, setRid] = useState(null)
  const inp = useRef()
  const reload = () => setList(cache())
  useEffect(() => { reload(); refreshCache().then(reload) }, [])
  useEffect(() => {
    const k = e => { if (!rid && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) inp.current && inp.current.focus() }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [rid])
  const addP = p => { setMsg(''); setCart(c => c.find(i => i.id === p.id) ? c.map(i => i.id === p.id ? { ...i, qty: i.qty + 1 } : i) : [...c, { ...p, qty: 1 }]) }
  const cats = [...new Set(list.map(p => p.category).filter(Boolean))].sort()
  const shown = list.filter(p => (!cat || p.category === cat) && (!q || (p.name + ' ' + p.barcode).toLowerCase().includes(q.toLowerCase())))
  const scan = e => {
    if (e.key !== 'Enter' || !q.trim()) return
    const t = q.trim(), p = list.find(x => x.barcode === t) || shown[0]
    p ? addP(p) : setMsg('Product not found: ' + t); setQ('')
  }
  const d = +disc || 0, total = cart.reduce((s, i) => s + i.price * i.qty, 0) - d, count = cart.reduce((s, i) => s + i.qty, 0)
  const done = id => { setCart([]); setDisc(0); reload(); setRid(id) }
  const pay = async () => {
    const cid = uid(), items = cart.map(i => ({ b: i.barcode, qty: i.qty })), codes = items.map(i => i.b)
    if (navigator.onLine) {
      const { data, error } = await sb.rpc('create_sale', { items, disc: d, cid })
      if (!error) { adjustCache(items); lowCheck(codes); return done(data) }
      if (!/fetch|network/i.test(error.message)) return setMsg(hint(error.message))
    }
    const id = saleLocal(cart, d, cid); lowCheck(codes); done(id)
  }
  return <Shell perm="pos"><h2>POS / Billing</h2>
    <div className="pos"><div>
      <div className="card"><input ref={inp} autoFocus style={{ width: '100%', fontSize: 16, padding: 12 }} placeholder="🔍 Scan a barcode or type a product name (Enter)" value={q} onChange={e => setQ(e.target.value)} onKeyDown={scan} />
        <b style={{ color: 'red' }}>{msg}</b><div style={{ marginTop: 6 }}>
          <span className={'chip' + (!cat ? ' on' : '')} onClick={() => setCat('')}>All</span>
          {cats.map(c => <span key={c} className={'chip' + (cat === c ? ' on' : '')} onClick={() => setCat(c)}>{c}</span>)}</div></div>
      <div className="pgrid">{shown.map(p => <div key={p.id} className={'pcard' + (p.stock <= 0 ? ' out' : '')} onClick={() => addP(p)}>
        {p.image ? <img className="pimg" src={p.image} alt="" /> : <div className="pimg">{p.name[0]}</div>}
        <b>{p.name}</b><div className="muted">{p.category || '-'}{p.shelf ? ' • Shelf ' + p.shelf : ''}</div>
        <div style={{ color: '#d6001c', fontWeight: 700 }}>{rs(p.price)}</div><div className="muted">Stock: {p.stock}</div></div>)}</div>
      {!list.length && <p className="muted">No products yet. Add products from the Products page.</p>}
    </div>
    <div id="cart" className="card" style={{ position: 'sticky', top: 16 }}><h3 style={{ marginTop: 0 }}>Cart</h3>
      <table><tbody>{cart.map(i => <tr key={i.id}><td>{i.name}<br /><span className="muted">{rs(i.price)}</span></td>
        <td><input className="sm" type="number" min="1" style={{ width: 60 }} value={i.qty} onChange={e => setCart(cart.map(x => x.id === i.id ? { ...x, qty: +e.target.value || 1 } : x))} /></td>
        <td>{rs(i.price * i.qty)}</td><td><button className="ghost" onClick={() => setCart(cart.filter(x => x.id !== i.id))}>✕</button></td></tr>)}</tbody></table>
      {!cart.length && <p className="muted">Scan a barcode or tap a product to add it</p>}
      <hr />Discount: <input className="sm" type="number" style={{ width: 90 }} value={disc} onChange={e => setDisc(e.target.value)} />
      <div className="big">Total: {rs(total)}</div><button style={{ width: '100%', padding: 14, fontSize: 16 }} disabled={!cart.length} onClick={pay}>Complete Sale</button></div></div>
    {cart.length > 0 && <div className="cartbar" onClick={() => document.getElementById('cart').scrollIntoView({ behavior: 'smooth' })}><span>🛒 {count} items</span><span>{rs(total)} • View cart ›</span></div>}
    {rid && <ReceiptModal id={rid} onClose={() => { setRid(null); inp.current && inp.current.focus() }} />}
  </Shell>
}
