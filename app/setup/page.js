'use client'
import { useEffect, useState } from 'react'
import Shell from '@/components/Shell'
import { sb } from '@/lib/supabase'
import { today } from '@/lib/util'
const CHECKS = [
  ['Settings table', () => sb.from('settings').select('id').limit(1)],
  ['Product columns (category, shelf, image)', () => sb.from('products').select('category,shelf,image').limit(1)],
  ['User columns (email, phone)', () => sb.from('profiles').select('email,phone').limit(1)],
  ['Expense category column', () => sb.from('expenses').select('category').limit(1)],
  ['Sales sync column', () => sb.from('sales').select('client_id').limit(1)],
  ['Finance summary function', () => sb.rpc('daily_summary', { f: today(), t: today() })],
  ['Save-product function', () => sb.rpc('upsert_product', { b: 'x', n: 'x', c: 0, pr: 0, ls: 0, qty: 'x', cat: null, sh: null, img: null })],
  ['Sale function', () => sb.rpc('create_sale', { items: [], disc: 'x', cid: null, ts: null, frc: false })],
]
const bad = e => e && /could not find|schema cache|does not exist|permission denied/i.test(e.message)
export default function Setup() {
  const [res, setRes] = useState([]), [sql, setSql] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const run = async () => {
    setBusy(true); const out = []
    for (const [n, f] of CHECKS) { try { const { error } = await f(); out.push({ n, ok: !bad(error), m: bad(error) ? error.message : '' }) } catch (e) { out.push({ n, ok: false, m: String(e) }) } }
    try { const j = await (await fetch('/api/users')).json(); out.push({ n: 'Secret key (only needed for password reset and delete user)', ok: !!j.hasKey, opt: true, m: j.hasKey ? '' : 'Optional. Creating users works without it. To enable the rest, paste SUPABASE_SECRET_KEY in .env.local and restart npm run dev.' }) } catch { }
    setRes(out); setBusy(false)
  }
  useEffect(() => { run(); fetch('/api/schema').then(r => r.text()).then(setSql) }, [])
  const copy = async () => { try { await navigator.clipboard.writeText(sql); setMsg('Copied ✔ Now paste it into the Supabase SQL Editor.') } catch { setMsg('Copy failed - open "Show SQL" below, click inside, press Ctrl+A then Ctrl+C.') } }
  const all = res.length > 0 && res.filter(r => !r.opt).every(r => r.ok)
  return <Shell perm="users"><h2>System Check</h2>
    <div className="card"><h3 style={{ marginTop: 0 }}>Database status {busy && '(checking...)'}</h3>
      {res.map(r => <div key={r.n} style={{ padding: '4px 0' }}>{r.ok ? '✅' : r.opt ? '⚠️' : '❌'} {r.n}{r.m && <div className="muted" style={{ marginLeft: 26 }}>{r.m}</div>}</div>)}
      {all && <p style={{ color: 'green', fontWeight: 700 }}>Everything is set up. You are ready to go ✔</p>}
      <button onClick={run} disabled={busy}>Check again</button></div>
    {!all && <div className="card"><h3 style={{ marginTop: 0 }}>How to fix (one time, 2 minutes)</h3>
      <ol style={{ lineHeight: 1.9 }}>
        <li>Click <b>Copy setup SQL</b> below.</li>
        <li>In Supabase open <b>SQL Editor → New query</b>.</li>
        <li>Click inside the empty editor, press <b>Ctrl + V</b> (make sure no text is partly selected).</li>
        <li>Click <b>Run</b>. If a warning popup appears, choose <b>Run this query</b>.</li>
        <li>The result must say <b>Success</b>. If it shows a red error, take a screenshot of it.</li>
        <li>Come back here and press <b>Check again</b>.</li></ol>
      <button onClick={copy} disabled={!sql}>Copy setup SQL</button> <b>{msg}</b>
      <details style={{ marginTop: 12 }}><summary>Show SQL</summary><textarea readOnly value={sql} style={{ width: '100%', height: 260, fontFamily: 'monospace', fontSize: 12 }} /></details></div>}
  </Shell>
}
