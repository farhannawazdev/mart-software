'use client'
import { useEffect, useState } from 'react'
import Shell from '@/components/Shell'
import ReceiptModal from '@/components/ReceiptModal'
import { sb } from '@/lib/supabase'
import { today, rs, range } from '@/lib/util'
import { localSales } from '@/lib/offline'
export default function Sales() {
  const [d, setD] = useState(today()), [rows, setRows] = useState([]), [rid, setRid] = useState(null), [loc, setLoc] = useState([])
  useEffect(() => { setLoc(Object.values(localSales())); const [a, b] = range(d, d); sb.from('sales').select('*').gte('created_at', a).lt('created_at', b).order('created_at', { ascending: false }).then(({ data }) => setRows(data || [])) }, [d])
  return <Shell perm="sales"><h2>Sales</h2>
    <div className="card"><input type="date" value={d} onChange={e => setD(e.target.value)} /> <b>{rows.length} bills - {rs(rows.reduce((a, s) => a + +s.total, 0))}</b>
      <table className="wide"><thead><tr><th>Receipt</th><th>Time</th><th>Cashier</th><th>Total</th><th></th></tr></thead><tbody>
        {loc.map(l => <tr key={l.id}><td>{l.number} (pending sync)</td><td>{new Date(l.created_at).toLocaleTimeString()}</td><td>{l.cashier_name}</td><td>{rs(l.total)}</td><td><button className="ghost" onClick={() => setRid(l.id)}>Receipt</button></td></tr>)}
        {rows.map(s => <tr key={s.id}><td>{s.number}</td><td>{new Date(s.created_at).toLocaleTimeString()}</td><td>{s.cashier_name}</td><td>{rs(s.total)}</td><td><button onClick={() => setRid(s.id)}>Receipt</button></td></tr>)}
      </tbody></table></div>
    {rid && <ReceiptModal id={rid} onClose={() => setRid(null)} />}
  </Shell>
}
