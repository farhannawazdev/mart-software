'use client'
import { useEffect, useState } from 'react'
import { sb } from '@/lib/supabase'
import { rs } from '@/lib/util'
import { localSales } from '@/lib/offline'
import { getSettings } from '@/lib/settings'
import { getDevice } from '@/lib/device'
export default function ReceiptModal({ id, sale, auto, onClose }) {
  const [s, setS] = useState(null), [st, setSt] = useState({ name: '100 Mart' })
  useEffect(() => {
    setSt(getSettings())
    if (sale) { setS(sale); return }
    if (String(id).startsWith('L')) { setS(localSales()[id] || false); return }
    sb.from('sales').select('*,sale_items(*)').eq('id', id).single().then(({ data }) => setS(data || false))
  }, [id, sale])
  const print = () => {
    document.body.style.setProperty('--pw', getDevice().width === '58' ? '48mm' : '72mm')
    document.body.classList.add('printreceipt'); window.print(); document.body.classList.remove('printreceipt')
  }
  useEffect(() => {
    if (!auto || !s) return
    const t = setTimeout(() => { print(); if (getDevice().autoClose) setTimeout(onClose, 300) }, 350)
    return () => clearTimeout(t)
  }, [auto, s])
  const sub = s ? s.sale_items.reduce((a, i) => a + i.qty * i.price, 0) : 0
  return <div className="rmodal"><div className="rbox">
    {s === null ? <p>Loading...</p> : s === false ? <p>Receipt not found</p> : <div className="receipt">
      <div style={{ textAlign: 'center' }}>{st.logo && <img src={st.logo} alt="" style={{ height: 50, objectFit: 'contain' }} />}
        <h3 style={{ margin: '4px 0' }}>{st.name}</h3>{st.address && <div>{st.address}</div>}{st.phone && <div>Tel: {st.phone}</div>}</div>
      <hr /><div>Receipt: <b>{s.number}</b><br />Date: {new Date(s.created_at).toLocaleString()}<br />Cashier: {s.cashier_name}</div><hr />
      <table width="100%"><tbody>{s.sale_items.map((i, k) => <tr key={k}><td>{i.name}<br />{i.qty} x {i.price}</td><td align="right">{i.qty * i.price}</td></tr>)}</tbody></table><hr />
      <div>Subtotal: {rs(sub)}<br />Discount: {rs(s.discount)}<br /><b>TOTAL: {rs(s.total)}</b></div><hr />
      <p style={{ textAlign: 'center' }}>Powered by Xanfar Tech<br />03197781723<br />xanfartech.com</p></div>}
    <div className="noprint" style={{ textAlign: 'center', marginTop: 14 }}>
      {s && s.local && <div className="muted">Offline receipt - the real RCP number is assigned after sync</div>}
      {s && <button onClick={print}>🖨 Print / Save as PDF</button>} <button className="ghost" onClick={onClose}>Close</button></div>
  </div></div>
}
