'use client'
import { useEffect, useState } from 'react'
import Shell from '@/components/Shell'
import { sb } from '@/lib/supabase'
import { hint } from '@/lib/util'
import { getSettings, loadSettings } from '@/lib/settings'
import { toThumb } from '@/lib/img'
export default function Settings() {
  const [f, setF] = useState({ name: '', address: '', phone: '', logo: '' }), [msg, setMsg] = useState('')
  useEffect(() => { setF(x => ({ ...x, ...getSettings() })); loadSettings().then(() => setF(x => ({ ...x, ...getSettings() }))) }, [])
  const pick = async e => { const file = e.target.files[0]; if (!file) return; const img = await toThumb(file, 220, 'png'); if (img) setF(x => ({ ...x, logo: img })) }
  const save = async () => {
    if (!navigator.onLine) return setMsg('Saving settings needs an internet connection')
    const { error } = await sb.from('settings').upsert({ id: 1, name: f.name, address: f.address, phone: f.phone, logo: f.logo || null })
    if (error) return setMsg(hint(error.message))
    await loadSettings(); setMsg('Saved ✔')
  }
  return <Shell perm="settings"><h2>Settings</h2><div className="card" style={{ maxWidth: 520 }}>
    <div style={{ textAlign: 'center', marginBottom: 12 }}>{f.logo ? <img src={f.logo} alt="" style={{ height: 90, objectFit: 'contain' }} /> : <div className="pimg" style={{ width: 90, height: 90, margin: '0 auto' }}>🛒</div>}<br />
      <input type="file" accept="image/*" onChange={pick} /> {f.logo && <button className="ghost" onClick={() => setF({ ...f, logo: '' })}>Remove logo</button>}</div>
    Mart name<br /><input style={{ width: '100%' }} value={f.name || ''} onChange={e => setF({ ...f, name: e.target.value })} /><br />
    Address (shown on receipt)<br /><input style={{ width: '100%' }} value={f.address || ''} onChange={e => setF({ ...f, address: e.target.value })} /><br />
    Phone (shown on receipt)<br /><input style={{ width: '100%' }} value={f.phone || ''} onChange={e => setF({ ...f, phone: e.target.value })} /><br />
    <button onClick={save}>Save</button> <b>{msg}</b></div></Shell>
}
