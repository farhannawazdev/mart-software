'use client'
import { useEffect, useState } from 'react'
import Shell from '@/components/Shell'
import { sb } from '@/lib/supabase'
import { rs, today, addDays, monthStart } from '@/lib/util'
import { cache, refreshCache } from '@/lib/offline'
const Z = { bills: 0, total_sales: 0, total_cost: 0, total_exp: 0 }
const net = r => +r.total_sales - +r.total_cost - +r.total_exp
export default function Dashboard() {
  const [rows, setRows] = useState([]), [recent, setRecent] = useState([]), [low, setLow] = useState([]), [err, setErr] = useState('')
  useEffect(() => {
    (async () => {
      const t = today(), y = addDays(t, -1), from = y < monthStart() ? y : monthStart()
      const { data, error } = await sb.rpc('daily_summary', { f: from, t }); setRows(data || []); if (error) setErr(error.message)
      const s = await sb.from('sales').select('*').order('created_at', { ascending: false }).limit(8); setRecent(s.data || [])
      await refreshCache(); setLow(cache().filter(p => p.stock <= p.low_stock))
    })()
  }, [])
  const t = today(), T = rows.find(r => r.d_day === t) || Z, Y = rows.find(r => r.d_day === addDays(t, -1)) || Z
  const M = rows.filter(r => r.d_day >= monthStart()).reduce((a, r) => ({ s: a.s + +r.total_sales, c: a.c + +r.total_cost, e: a.e + +r.total_exp, b: a.b + +r.bills }), { s: 0, c: 0, e: 0, b: 0 })
  const diff = +T.total_sales - +Y.total_sales
  return <Shell perm="finance"><h2>Dashboard</h2>
    {err && <div className="card" style={{ color: '#c00' }}>Could not load the summary: {err}. Open <b>System Check</b> in the menu to fix the database setup.</div>}
    <div className="grid">
      <div className="card">Today's Sales<div className="big">{rs(T.total_sales)}</div><span className="muted">{T.bills} bills</span></div>
      <div className="card">Today's Expenses<div className="big">{rs(T.total_exp)}</div></div>
      <div className="card">Today's Profit<div className="big">{rs(net(T))}</div><span className="muted">sales - cost - expenses</span></div>
      <div className="card">Yesterday's Sales<div className="big">{rs(Y.total_sales)}</div><span className="muted" style={{ color: diff >= 0 ? 'green' : 'red' }}>Today is {rs(Math.abs(diff))} {diff >= 0 ? 'higher' : 'lower'}</span></div>
    </div>
    <div className="grid">
      <div className="card">This Month's Sales<div className="big">{rs(M.s)}</div><span className="muted">{M.b} bills</span></div>
      <div className="card">This Month's Expenses<div className="big">{rs(M.e)}</div></div>
      <div className="card">This Month's Net Profit<div className="big">{rs(M.s - M.c - M.e)}</div></div>
    </div>
    <div className="card"><h3 style={{ marginTop: 0 }}>⚠️ Low stock ({low.length})</h3>{low.length ? <table className="wide"><tbody>{low.map(p => <tr key={p.id}><td>{p.name}</td><td>{p.category}</td><td>Shelf {p.shelf || '-'}</td><td style={{ color: 'red', fontWeight: 700 }}>{p.stock} left</td></tr>)}</tbody></table> : <span className="muted">All products are well stocked</span>}</div>
    <div className="card"><h3 style={{ marginTop: 0 }}>Recent sales</h3><table className="wide"><tbody>{recent.map(s => <tr key={s.id}><td>{s.number}</td><td>{new Date(s.created_at).toLocaleString()}</td><td>{s.cashier_name}</td><td>{rs(s.total)}</td></tr>)}</tbody></table></div>
  </Shell>
}
