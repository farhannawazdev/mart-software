'use client'
import { useEffect, useState } from 'react'
import Shell from '@/components/Shell'
import { sb } from '@/lib/supabase'
import { today, rs, addDays, monthStart, hint } from '@/lib/util'
import { expenseLocal } from '@/lib/offline'
export default function Finance() {
  const [from, setFrom] = useState(monthStart()), [to, setTo] = useState(today()), [rows, setRows] = useState([]), [exp, setExp] = useState([]), [e, setE] = useState({ title: '', category: '', amount: '', day: today() }), [err, setErr] = useState('')
  const load = async () => {
    const { data, error } = await sb.rpc('daily_summary', { f: from, t: to }); setRows(data || []); setErr(error ? hint(error.message) : '')
    const x = await sb.from('expenses').select('*').gte('day', from).lte('day', to).order('day', { ascending: false }).limit(500); setExp(x.data || [])
  }
  useEffect(() => { load() }, [from, to])
  const T = rows.reduce((a, r) => ({ s: a.s + +r.total_sales, c: a.c + +r.total_cost, e: a.e + +r.total_exp }), { s: 0, c: 0, e: 0 })
  const addExp = async () => {
    if (!e.title || !e.amount) return
    const row = { title: e.title, category: e.category || null, amount: +e.amount, day: e.day }; let ok = false
    if (navigator.onLine) { const { error } = await sb.from('expenses').insert(row); ok = !error || !/fetch|network/i.test(error.message); if (error && ok) return alert(hint(error.message)) }
    if (!ok) expenseLocal(row)
    setE({ ...e, title: '', amount: '' }); load()
  }
  const del = async x => { if (navigator.onLine && confirm('Delete this expense?')) { await sb.from('expenses').delete().eq('id', x.id); load() } }
  const quick = (a, b) => { setFrom(a); setTo(b) }
  return <Shell perm="finance"><h2>Finance</h2>
    {err && <div className="card" style={{ color: '#c00' }}>{err}</div>}
    <div className="card">From <input type="date" value={from} onChange={x => setFrom(x.target.value)} /> To <input type="date" value={to} onChange={x => setTo(x.target.value)} />
      <button className="ghost" onClick={() => quick(today(), today())}>Today</button> <button className="ghost" onClick={() => quick(addDays(today(), -1), addDays(today(), -1))}>Yesterday</button> <button className="ghost" onClick={() => quick(monthStart(), today())}>This month</button></div>
    <div className="grid">{[['Sales', T.s], ['Product cost', T.c], ['Gross profit', T.s - T.c], ['Expenses', T.e], ['Net profit', T.s - T.c - T.e]].map(([l, v]) => <div className="card" key={l}>{l}<div className="big">{rs(v)}</div></div>)}</div>
    <div className="card"><h3 style={{ marginTop: 0 }}>Add expense</h3>
      <input placeholder="Title (rent, electricity, salary...)" value={e.title} onChange={x => setE({ ...e, title: x.target.value })} />
      <input placeholder="Category" value={e.category} onChange={x => setE({ ...e, category: x.target.value })} />
      <input type="number" placeholder="Amount" value={e.amount} onChange={x => setE({ ...e, amount: x.target.value })} />
      <input type="date" value={e.day} onChange={x => setE({ ...e, day: x.target.value })} /><button onClick={addExp}>Add Expense</button>
      <table className="wide"><thead><tr><th>Date</th><th>Title</th><th>Category</th><th>Amount</th><th></th></tr></thead><tbody>
        {exp.map(x => <tr key={x.id}><td>{x.day}</td><td>{x.title}</td><td>{x.category}</td><td>{rs(x.amount)}</td><td><button className="ghost" onClick={() => del(x)}>Delete</button></td></tr>)}</tbody></table></div>
    <div className="card"><h3 style={{ marginTop: 0 }}>Day by day</h3><table className="wide"><thead><tr><th>Date</th><th>Bills</th><th>Sales</th><th>Expenses</th><th>Profit</th></tr></thead><tbody>
      {rows.map(r => <tr key={r.d_day}><td>{r.d_day}</td><td>{r.bills}</td><td>{rs(r.total_sales)}</td><td>{rs(r.total_exp)}</td><td><b>{rs(+r.total_sales - +r.total_cost - +r.total_exp)}</b></td></tr>)}</tbody></table></div>
  </Shell>
}
