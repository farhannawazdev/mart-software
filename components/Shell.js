'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { sb } from '@/lib/supabase'
import { getQ, sync, cachedMe, saveMe, refreshCache } from '@/lib/offline'
import { getSettings, loadSettings } from '@/lib/settings'
const NAV = [['dashboard', 'Dashboard', 'finance'], ['pos', 'POS', 'pos'], ['devices', 'Printer & Scanner', 'pos'], ['products', 'Products', 'products'], ['shelves', 'Shelves', 'shelves'], ['barcodes', 'Barcodes', 'barcode'], ['sales', 'Sales', 'sales'],
  ['finance', 'Finance', 'finance'], ['notifications', 'Notifications', 'notifications'], ['users', 'Users', 'users'], ['settings', 'Settings', 'settings'], ['setup', 'System Check', 'users']]
const beep = () => { try { const c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(); o.connect(c.destination); o.frequency.value = 880; o.start(); setTimeout(() => { o.stop(); c.close() }, 500) } catch { } }
function Go({ to }) { const r = useRouter(); useEffect(() => { r.replace(to) }, []); return <p>Loading...</p> }
export default function Shell({ perm, children }) {
  const r = useRouter(), path = usePathname()
  const [me, setMe] = useState(null), [toast, setToast] = useState(''), [pend, setPend] = useState(0), [on, setOn] = useState(true), [low, setLow] = useState(null), [err, setErr] = useState(''), [st, setSt] = useState({ name: '100 Mart' }), [menu, setMenu] = useState(false)
  const say = m => { setToast(m); setTimeout(() => setToast(''), 5000) }
  const doSync = async () => { const x = await sync(); setPend(getQ().length); say(x.err ? 'Sync error: ' + x.err : x.done ? x.done + ' entries uploaded ✔' : 'Everything is synced ✔') }
  const logout = async () => { localStorage.removeItem('me'); await sb.auth.signOut(); r.replace('/') }
  useEffect(() => {
    setSt(getSettings()); loadSettings()
    ;(async () => {
      let ses = null; try { ses = (await sb.auth.getSession()).data.session } catch { }
      const c = cachedMe()
      if (!ses && (navigator.onLine || !c)) return r.replace('/')
      let p = null, er = ''
      if (navigator.onLine) {
        try {
          const load = () => sb.from('profiles').select('*').eq('id', ses.user.id).maybeSingle()
          let x = await load(); p = x.data; er = x.error ? x.error.message : ''
          if (!p) { await sb.rpc('ensure_profile'); x = await load(); p = x.data; er = x.error ? x.error.message : er }
        } catch (z) { er = String(z) }
      }
      if (p) saveMe(p)
      if (p || c) { setMe(p || c); refreshCache() } else setErr(er || 'Profile not found for this user')
    })()
    const up = () => setPend(getQ().length), net = () => { setOn(navigator.onLine); if (navigator.onLine && getQ().length) doSync() }
    const lw = e => { setLow(e.detail); beep() }, ss = () => setSt(getSettings())
    setOn(navigator.onLine); up(); net()
    addEventListener('qchange', up); addEventListener('online', net); addEventListener('offline', net); addEventListener('lowstock', lw); addEventListener('settings', ss)
    const ch = sb.channel('n').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, p => say(p.new.message)).subscribe()
    return () => { removeEventListener('qchange', up); removeEventListener('online', net); removeEventListener('offline', net); removeEventListener('lowstock', lw); removeEventListener('settings', ss); sb.removeChannel(ch) }
  }, [])
  if (!me) return err ? <div className="card" style={{ maxWidth: 520, margin: '60px auto' }}><h3 style={{ color: '#d6001c' }}>Could not load your profile</h3><p>{err}</p>
    <p>Open the Supabase SQL Editor, run the full supabase/schema.sql file, then log in again.</p><button onClick={logout}>Logout</button></div> : <p style={{ padding: 24 }}>Loading...</p>
  const ok = k => me.role === 'admin' || (me.permissions || []).includes(k)
  const first = NAV.find(n => ok(n[2]))
  return <>
    <div className="topbar"><button onClick={() => setMenu(!menu)}>☰</button><b>{st.name}</b></div>
    {menu && <div className="scrim" onClick={() => setMenu(false)} />}
    <div className={'side' + (menu ? ' open' : '')}><div className="brand">{st.logo && <img src={st.logo} alt="" />}<h3>{st.name}</h3></div>
      {NAV.filter(n => ok(n[2])).map(([k, l]) => <Link key={k} href={'/' + k} className={path === '/' + k ? 'on' : ''} onClick={() => setMenu(false)}>{l}</Link>)}
      <div style={{ marginTop: 'auto', paddingTop: 12 }}><div style={{ fontSize: 13, marginBottom: 6 }}>{on ? '🟢 Online' : '🔴 Offline (saving locally)'}</div>
        <button className="ghost" style={{ width: '100%' }} disabled={!on || !pend} onClick={doSync}>⟳ Sync ({pend})</button><br /><br />
        <small>{me.name}</small><br /><a href="#" onClick={logout}>Logout</a></div></div>
    {toast && <div className="toast">🔔 {toast}</div>}
    {low && <div className="modal"><div className="box"><div style={{ fontSize: 46 }}>⚠️</div><h2 style={{ color: '#d6001c' }}>Low Stock!</h2>
      {low.map(l => <p key={l}><b>{l}</b></p>)}
      <button className="ghost" onClick={() => setLow(null)}>Cancel</button> <Link className="btn" href="/products" onClick={() => setLow(null)}>Change / Add Stock</Link></div></div>}
    <div className="main">{ok(perm) ? children : (first && path === '/dashboard' ? <Go to={'/' + first[0]} /> : <h3>You do not have access to this page</h3>)}</div>
  </>
}
