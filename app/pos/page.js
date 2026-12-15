'use client'
import { useEffect, useRef, useState } from 'react'
import Shell from '@/components/Shell'
import ReceiptModal from '@/components/ReceiptModal'
import { sb } from '@/lib/supabase'
import { rs, hint, beep } from '@/lib/util'
import { getDevice } from '@/lib/device'
import { cache, refreshCache, adjustCache, saleLocal, lowCheck, uid } from '@/lib/offline'
const QTY = /^(\d{1,3})\s*[*xX]\s*(.+)$/
export default function POS() {
  const [list, setList] = useState([]), [q, setQ] = useState(''), [cat, setCat] = useState(''), [cart, setCart] = useState([]), [disc, setDisc] = useState(0), [msg, setMsg] = useState(''), [rid, setRid] = useState(null), [last, setLast] = useState(null), [busy, setBusy] = useState(false)
  const inp = useRef(), payRef = useRef()
  const reload = () => setList(cache())
  useEffect(() => { reload(); refreshCache().then(reload) }, [])
  useEffect(() => {
    const k = e => {
      if (rid) return
      if (e.key === 'F9') { e.preventDefault(); payRef.current && payRef.current(); return }
      if (!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) inp.current && inp.current.focus()
    }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [rid])
  const addP = (p, n = 1) => { setMsg(''); setLast({ name: p.name, price: p.price, n }); beep(true); setCart(c => c.find(i => i.id === p.id) ? c.map(i => i.id === p.id ? { ...i, qty: i.qty + n } : i) : [...c, { ...p, qty: n }]) }
  const chg = (id, d) => setCart(c => c.map(i => i.id === id ? { ...i, qty: Math.max(1, i.qty + d) } : i))
  const m = q.match(QTY), term = (m ? m[2] : q).trim()
  const cats = [...new Set(list.map(p => p.category).filter(Boolean))].sort()
  const shown = list.filter(p => (!cat || p.category === cat) && (!term || (p.name + ' ' + p.barcode).toLowerCase().includes(term.toLowerCase())))
  const scan = e => {
    if (e.key !== 'Enter' || !term) return
    const p = list.find(x => x.barcode === term) || (/^\d{6,}$/.test(term) ? null : list.find(x => x.name.toLowerCase().includes(term.toLowerCase())))
    if (p) addP(p, m ? +m[1] : 1); else { setMsg('Product not found: ' + term); beep(false) }
    setQ('')
  }
  const d = +disc || 0, total = cart.reduce((s, i) => s + i.price * i.qty, 0) - d, count = cart.reduce((s, i) => s + i.qty, 0)
  const done = id => { setCart([]); setDisc(0); setLast(null); reload(); setRid({ id, auto: getDevice().autoPrint }) }
  const pay = async () => {
    if (busy || !cart.length) return
    setBusy(true)
    const cid = uid(), items = cart.map(i => ({ b: i.barcode, qty: i.qty })), codes = items.map(i => i.b)
    try {
      if (navigator.onLine) {
        const { data, error } = await sb.rpc('create_sale', { items, disc: d, cid })
        if (!error) { adjustCache(items); lowCheck(codes); return done(data) }
        if (!/fetch|network/i.test(error.message)) return setMsg(hint(error.message))
      }
      const id = saleLocal(cart, d, cid); lowCheck(codes); done(id)
    } finally { setBusy(false) }
  }
  payRef.current = pay
  return <Shell perm="pos"><h2>POS / Billing</h2>
    <div className="pos"><div>
      <div className="card"><input ref={inp} autoFocus style={{ width: '100%', fontSize: 16, padding: 12 }} placeholder="🔍 Scan a barcode or type a product name (Enter)" value={q} onChange={e => setQ(e.target.value)} onKeyDown={scan} />
        <div className="muted">Tip: every scan adds 1 piece. Type <b>3*</b> and then scan to add 3 pieces. Press <b>F9</b> to complete the sale.</div>
        {last && <div style={{ fontSize: 20, fontWeight: 700, color: 'green', margin: '8px 0' }}>✔ {last.name} × {last.n} — {rs(last.price)}</div>}
        <b style={{ color: 'red' }}>{msg}</b><div style={{ marginTop: 6 }}>
          <span className={'chip' + (!cat ? ' on' : '')} onClick={() => setCat('')}>All</span>
          {cats.map(c => <span key={c} className={'chip' + (cat === c ? ' on' : '')} onClick={() => setCat(c)}>{c}</span>)}</div></div>
      <div className="pgrid">{shown.map(p => <div key={p.id} className={'pcard' + (p.stock <= 0 ? ' out' : '')} onClick={() => addP(p)}>
        {p.image ? <img className="pimg" src={p.image} alt="" /> : <div className="pimg">{p.name[0]}</div>}
        <b>{p.name}</b><div className="muted">{p.category || '-'}{p.shelf ? ' • Shelf ' + p.shelf : ''}</div>
        <div style={{ color: '#d6001c', fontWeight: 700 }}>{rs(p.price)}</div><div className="muted">Stock: {p.stock}</div></div>)}</div>
      {!list.length && <p className="muted">No products yet. Add products from the Products page.</p>}
    </div>
    <div id="cart" className="card" style={{ position: 'sticky', top: 16 }}><h3 style={{ marginTop: 0 }}>Cart ({count} items)</h3>
      <table><tbody>{cart.map(i => <tr key={i.id}><td>{i.name}<br /><span className="muted">{rs(i.price)}</span></td>
        <td style={{ whiteSpace: 'nowrap' }}><button className="ghost" style={{ padding: '2px 9px' }} onClick={() => chg(i.id, -1)}>−</button> <b style={{ color: i.qty > i.stock ? 'red' : '' }}>{i.qty}</b> <button className="ghost" style={{ padding: '2px 9px' }} onClick={() => chg(i.id, 1)}>+</button></td>
        <td>{rs(i.price * i.qty)}</td><td><button className="ghost" onClick={() => setCart(cart.filter(x => x.id !== i.id))}>✕</button></td></tr>)}</tbody></table>
      {!cart.length && <p className="muted">Scan a barcode or tap a product to add it</p>}
      <hr />Discount: <input className="sm" type="number" style={{ width: 90 }} value={disc} onChange={e => setDisc(e.target.value)} />
      <div className="big">Total: {rs(total)}</div><button style={{ width: '100%', padding: 14, fontSize: 16 }} disabled={!cart.length || busy} onClick={pay}>Complete Sale & Print (F9)</button></div></div>
    {cart.length > 0 && <div className="cartbar" onClick={() => document.getElementById('cart').scrollIntoView({ behavior: 'smooth' })}><span>🛒 {count} items</span><span>{rs(total)} • View cart ›</span></div>}
    {rid && <ReceiptModal id={rid.id} auto={rid.auto} onClose={() => { setRid(null); inp.current && inp.current.focus() }} />}
  </Shell>
}
