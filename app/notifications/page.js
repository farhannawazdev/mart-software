'use client'
import { useEffect, useState } from 'react'
import Shell from '@/components/Shell'
import { sb } from '@/lib/supabase'
export default function Notifications() {
  const [l, setL] = useState([])
  useEffect(() => { sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(100).then(({ data }) => setL(data || [])) }, [])
  return <Shell perm="notifications"><h2>Notifications</h2><div className="card"><table><tbody>
    {l.map(n => <tr key={n.id}><td>{n.message}</td><td>{new Date(n.created_at).toLocaleString()}</td></tr>)}</tbody></table></div></Shell>
}
