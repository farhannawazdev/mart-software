'use client'
import { useEffect, useState } from 'react'
import Shell from '@/components/Shell'
import { createClient } from '@supabase/supabase-js'
import { sb } from '@/lib/supabase'
const PERMS = [['pos', 'POS'], ['products', 'Products'], ['shelves', 'Shelves'], ['barcode', 'Barcodes'], ['sales', 'Sales'], ['finance', 'Finance'], ['notifications', 'Notifications'], ['users', 'Users'], ['settings', 'Settings']]
const blank = { name: '', phone: '', email: '', password: '', permissions: ['pos', 'sales'] }
async function api(body) {
  const { data: { session } } = await sb.auth.getSession()
  const r = await fetch('/api/users', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(body) })
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Server error ' + r.status); return j
}
// Fallback that needs no secret key: sign the user up with a temporary client (does not log the admin out)
async function signUpUser(f) {
  const tmp = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } })
  const { data, error } = await tmp.auth.signUp({ email: f.email.trim(), password: f.password })
  if (error) throw new Error(error.message)
  if (!data.user || (data.user.identities && !data.user.identities.length)) throw new Error('This email is already registered')
  const { error: e2 } = await sb.from('profiles').update({ name: f.name, phone: f.phone || null, role: 'cashier', permissions: f.permissions, email: f.email.trim() }).eq('id', data.user.id)
  if (e2) throw new Error(e2.message)
  return data.session ? 'User created ✔ They can now log in with this email and password'
    : 'User created, but Supabase is asking for email confirmation. In Supabase open Authentication → Sign In / Providers → Email and turn OFF "Confirm email". For this user, open Authentication → Users and confirm the email manually.'
}
const tog = (arr, p, on) => on ? [...new Set([...(arr || []), p])] : (arr || []).filter(x => x !== p)
export default function Users() {
  const [l, setL] = useState([]), [f, setF] = useState(blank), [msg, setMsg] = useState(''), [show, setShow] = useState(false), [busy, setBusy] = useState(false)
  const load = () => sb.from('profiles').select('*').order('name').then(({ data }) => setL(data || []))
  useEffect(() => { load() }, [])
  const upd = (id, p) => setL(l.map(u => u.id === id ? { ...u, ...p } : u))
  const create = async () => {
    if (!f.name || !f.email || f.password.length < 6) return setMsg('Name, email and a password of at least 6 characters are required')
    setBusy(true); setMsg('Creating user...')
    try {
      try { await api({ action: 'create', ...f, role: 'cashier' }); setMsg('User created ✔ They can now log in with this email and password') }
      catch (x) { if (!/SECRET_KEY|secret key|Server error/i.test(x.message)) throw x; setMsg(await signUpUser(f)) }
      setF(blank); load()
    } catch (x) { setMsg('Could not create user: ' + x.message) }
    setBusy(false)
  }
  const save = async u => { const { error } = await sb.from('profiles').update({ name: u.name, phone: u.phone, role: u.role, permissions: u.permissions }).eq('id', u.id); alert(error ? error.message : 'Saved') }
  const pass = async u => { const p = prompt('New password (at least 6 characters):'); if (!p) return; try { await api({ action: 'password', id: u.id, password: p }); alert('Password changed') } catch (x) { alert(x.message) } }
  const del = async u => { if (confirm('Delete ' + u.name + '?')) try { await api({ action: 'delete', id: u.id }); load() } catch (x) { alert(x.message) } }
  const Perms = ({ arr, on }) => PERMS.map(([k, n]) => <label key={k} style={{ marginRight: 12, whiteSpace: 'nowrap' }}><input type="checkbox" checked={(arr || []).includes(k)} onChange={e => on(tog(arr, k, e.target.checked))} />{n}</label>)
  return <Shell perm="users"><h2>Users & Access</h2>
    <div className="card"><h3 style={{ marginTop: 0 }}>Create a new user</h3>
      <input placeholder="Name / counter name (e.g. Oksha Counter)" style={{ width: 300 }} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
      <input placeholder="Phone" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /><br />
      <input type="email" placeholder="Email (used to log in)" style={{ width: 300 }} value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
      <input type={show ? 'text' : 'password'} placeholder="Password" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
      <label><input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)} />Show password</label><br />
      <b>What can this user access?</b><br /><Perms arr={f.permissions} on={p => setF({ ...f, permissions: p })} /><br />
      <button onClick={create} disabled={busy}>Create User</button> <b>{msg}</b></div>
    {l.map(u => <div className="card" key={u.id}>
      <input value={u.name || ''} onChange={e => upd(u.id, { name: e.target.value })} placeholder="Counter name" />
      <input value={u.phone || ''} onChange={e => upd(u.id, { phone: e.target.value })} placeholder="Phone" /> <span className="muted">{u.email}</span>
      <select value={u.role} onChange={e => upd(u.id, { role: e.target.value })}><option value="cashier">Staff</option><option value="admin">Super Admin (full access)</option></select><br />
      <Perms arr={u.permissions} on={p => upd(u.id, { permissions: p })} /><br />
      <button onClick={() => save(u)}>Save</button> <button className="ghost" onClick={() => pass(u)}>Change password</button> <button className="ghost" onClick={() => del(u)}>Delete</button></div>)}
  </Shell>
}
