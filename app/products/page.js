'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Shell from '@/components/Shell'
import { sb } from '@/lib/supabase'
import { rs, hint } from '@/lib/util'
import { cache, refreshCache, productLocal, applyProduct } from '@/lib/offline'
import { ean13 } from '@/lib/barcode'
import { toThumb } from '@/lib/img'
const focus = id => setTimeout(() => { const el = document.getElementById(id); el && el.focus() }, 60)
const empty = { barcode: '', name: '', cost: '', price: '', add: '', low_stock: 5, category: '', shelf: '', image: '' }
const fill = p => { const o = { ...empty }; for (const k in empty) if (p[k] != null) o[k] = p[k]; return { ...o, add: '' } }
export default function Products() {
  const r = useRouter()
  const [list, setList] = useState([]), [f, setF] = useState(empty), [ex, setEx] = useState(null), [msg, setMsg] = useState(''), [s, setS] = useState(''), [cat, setCat] = useState('')
  const load = async () => { await refreshCache(); setList(cache()) }
  useEffect(() => { setList(cache()); load(); const c = new URLSearchParams(location.search).get('code'); if (c) { setF(x => ({ ...x, barcode: c })); look(c) } }, [])
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const look = async code => {
    const b = String(code || f.barcode || '').trim(); if (!b) return
    const found = cache().find(p => p.barcode === b)
    if (found) { setEx(found); setF(fill(found)); setMsg('This product already exists - enter a quantity to add stock, or edit its details'); focus('f-add'); return }
    setEx(null)
    if (!navigator.onLine) return setMsg('Offline: please type the product name')
    setMsg('Looking up the product name...')
    try {
      const j = await (await fetch(`https://world.openfoodfacts.org/api/v0/product/${b}.json`)).json(), nm = j.product && j.product.product_name
      setF(x => ({ ...x, name: x.name || nm || '' })); setMsg(nm ? 'Name found' : 'Please type the product name'); focus(nm ? 'f-price' : 'f-name')
    } catch { setMsg('Please type the product name') }
  }
  const pic = async e => { const file = e.target.files[0]; if (!file) return; const img = await toThumb(file, 160); if (img) setF(x => ({ ...x, image: img })) }
  const save = async () => {
    const b = String(f.barcode || '').trim(); if (!b || !f.name) return setMsg('Barcode and product name are required')
    const row = { barcode: b, name: String(f.name).trim(), cost: +f.cost || 0, price: +f.price || 0, low_stock: +f.low_stock || 5, category: String(f.category || '').trim() || null, shelf: String(f.shelf || '').trim() || null, image: f.image || null }, qty = +f.add || 0
    let done = false
    if (navigator.onLine) {
      const { error } = await sb.rpc('upsert_product', { b, n: row.name, c: row.cost, pr: row.price, ls: row.low_stock, qty, cat: row.category, sh: row.shelf, img: row.image })
      if (!error) done = true; else if (!/fetch|network/i.test(error.message)) return setMsg(hint(error.message))
    }
    if (done) { applyProduct(row, qty); await refreshCache() } else productLocal(row, qty)
    setMsg(done ? 'Saved ✔' : 'Saved offline - press Sync when the internet is back'); setF(empty); setEx(null); setList(cache()); focus('f-barcode')
  }
  const del = async p => { if (!navigator.onLine) return alert('Deleting needs an internet connection'); if (confirm('Delete ' + p.name + '?')) { await sb.from('products').delete().eq('id', p.id); load() } }
  const cats = [...new Set(list.map(p => p.category).filter(Boolean))].sort()
  return <Shell perm="products"><h2>Products & Inventory</h2>
    <div className="card"><b>Scan a barcode, type one, or press "Generate"</b><br />
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 8 }}>
        <div style={{ textAlign: 'center' }}>{f.image ? <img src={f.image} alt="" style={{ width: 110, height: 110, objectFit: 'contain', background: '#f3f3f3', borderRadius: 10 }} /> : <div className="pimg" style={{ width: 110, height: 110 }}>📷</div>}
          <input type="file" accept="image/*" onChange={pic} style={{ width: 110, fontSize: 11 }} /></div>
        <div style={{ flex: 1, minWidth: 240 }}>
          <input id="f-barcode" autoFocus placeholder="Barcode" value={f.barcode} onChange={set('barcode')} onKeyDown={e => e.key === 'Enter' && look()} onBlur={() => look()} />
          <button className="ghost" onClick={() => setF({ ...f, barcode: ean13() })}>Generate</button><br />
          <input id="f-name" placeholder="Product name" value={f.name} onChange={set('name')} />
          <input list="cats" placeholder="Category (type a new one to create it)" value={f.category} onChange={set('category')} /><datalist id="cats">{cats.map(c => <option key={c} value={c} />)}</datalist>
          <input placeholder="Shelf code (e.g. A-12)" value={f.shelf} onChange={set('shelf')} /><br />
          <input type="number" placeholder="Cost price" value={f.cost} onChange={set('cost')} />
          <input id="f-price" type="number" placeholder="Sale price" value={f.price} onChange={set('price')} />
          <input id="f-add" type="number" placeholder={ex ? `Add quantity (now ${ex.stock})` : 'Quantity'} value={f.add} onChange={set('add')} />
          <input type="number" placeholder="Low stock alert at" value={f.low_stock} onChange={set('low_stock')} /><br />
          <button onClick={save}>Save</button> <button className="ghost" onClick={() => { setF(empty); setEx(null); setMsg('') }}>Clear</button> <b>{msg}</b></div></div></div>
    <div className="card"><input placeholder="Search..." value={s} onChange={e => setS(e.target.value)} />
      <span className={'chip' + (!cat ? ' on' : '')} onClick={() => setCat('')}>All</span>{cats.map(c => <span key={c} className={'chip' + (cat === c ? ' on' : '')} onClick={() => setCat(c)}>{c}</span>)}
      <table className="wide"><thead><tr><th></th><th>Barcode</th><th>Name</th><th>Category</th><th>Shelf</th><th>Cost</th><th>Price</th><th>Stock</th><th></th></tr></thead><tbody>
        {list.filter(p => (!cat || p.category === cat) && (p.name + p.barcode).toLowerCase().includes(s.toLowerCase())).map(p => <tr key={p.id}>
          <td>{p.image ? <img className="thumb" src={p.image} alt="" /> : <span className="thumb">{p.name[0]}</span>}</td>
          <td>{p.barcode}</td><td>{p.name}</td><td>{p.category}</td><td>{p.shelf}</td><td>{rs(p.cost)}</td><td>{rs(p.price)}</td>
          <td style={{ color: p.stock <= p.low_stock ? 'red' : '', fontWeight: 700 }}>{p.stock}</td>
          <td style={{ whiteSpace: 'nowrap' }}><button className="ghost" onClick={() => { setEx(p); setF(fill(p)); scrollTo(0, 0) }}>Edit</button> <button className="ghost" onClick={() => r.push('/barcodes?code=' + p.barcode)}>Label</button> <button onClick={() => del(p)}>Delete</button></td></tr>)}
      </tbody></table></div>
  </Shell>
}
