'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { sb } from '@/lib/supabase'
import { getSettings } from '@/lib/settings'
export default function Login() {
  const r = useRouter(), [e, setE] = useState(''), [p, setP] = useState(''), [show, setShow] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [st, setSt] = useState({ name: '100 Mart' })
  useEffect(() => { setSt(getSettings()) }, [])
  const go = async () => {
    setBusy(true); setErr('')
    const { error } = await sb.auth.signInWithPassword({ email: e.trim(), password: p })
    setBusy(false); error ? setErr(error.message) : r.replace('/dashboard')
  }
  const inp = { width: '100%', padding: '14px 16px', fontSize: 16, border: '1.5px solid #e5e5e5', borderRadius: 12, margin: '6px 0 18px', outline: 'none' }
  const lbl = { fontSize: 14, fontWeight: 600, color: '#444' }
  return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#d6001c,#8f0013)', padding: 16 }}>
    <div style={{ background: '#fff', width: '100%', maxWidth: 440, borderRadius: 24, padding: '40px 28px', boxShadow: '0 25px 60px #0005', textAlign: 'center' }}>
      <div style={{ width: 78, height: 78, margin: '0 auto 16px', borderRadius: 22, background: st.logo ? '#fff' : '#d6001c', color: '#fff', fontSize: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 20px #d6001c33' }}>{st.logo ? <img src={st.logo} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: 18 }} /> : '🛒'}</div>
      <h1 style={{ margin: 0, fontSize: 28, color: '#d6001c' }}>{st.name}</h1>
      <p style={{ color: '#888', margin: '6px 0 28px' }}>Mart Management System - sign in to continue</p>
      <div style={{ textAlign: 'left' }}>
        <label style={lbl}>Email</label>
        <input style={inp} type="email" placeholder="you@example.com" value={e} onChange={x => setE(x.target.value)} />
        <label style={lbl}>Password</label>
        <div style={{ position: 'relative' }}>
          <input style={{ ...inp, paddingRight: 100 }} type={show ? 'text' : 'password'} placeholder="••••••••" value={p} onChange={x => setP(x.target.value)} onKeyDown={x => x.key === 'Enter' && go()} />
          <span onClick={() => setShow(!show)} style={{ position: 'absolute', right: 16, top: 20, cursor: 'pointer', color: '#d6001c', fontSize: 13, fontWeight: 600 }}>{show ? '🙈 Hide' : '👁 Show'}</span>
        </div>
        {err && <p style={{ background: '#fff0f0', color: '#c00', padding: '10px 14px', borderRadius: 10, fontSize: 14, margin: '0 0 16px' }}>{err}</p>}
        <button onClick={go} disabled={busy} style={{ width: '100%', padding: 16, fontSize: 17, fontWeight: 700, borderRadius: 12, marginTop: 4 }}>{busy ? 'Please wait...' : 'Login'}</button>
      </div>
      <p style={{ color: '#aaa', fontSize: 12, marginTop: 26 }}>Powered by Xanfar Tech</p>
    </div></div>
}
