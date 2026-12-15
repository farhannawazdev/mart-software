'use client'
import { useEffect, useState } from 'react'
import Shell from '@/components/Shell'
import ReceiptModal from '@/components/ReceiptModal'
import { cache, refreshCache } from '@/lib/offline'
import { getDevice, setDevice } from '@/lib/device'
import { rs } from '@/lib/util'
const sample = { id: 'T', number: 'TEST-0001', created_at: new Date().toISOString(), cashier_name: 'Test', discount: 0, total: 350, sale_items: [{ name: 'Sample item A', qty: 2, price: 100 }, { name: 'Sample item B', qty: 1, price: 150 }] }
export default function Devices() {
  const [d, setD] = useState({ autoPrint: true, autoClose: true, width: '80' }), [t, setT] = useState(''), [t0, setT0] = useState(0), [res, setRes] = useState(null), [test, setTest] = useState(false)
  useEffect(() => { setD(getDevice()); refreshCache() }, [])
  const upd = p => { const n = { ...d, ...p }; setD(n); setDevice(n) }
  const change = e => { if (!t) setT0(performance.now()); setT(e.target.value) }
  const scan = e => {
    if (e.key !== 'Enter' || !t.trim()) return
    const code = t.trim(), ms = performance.now() - t0
    setRes({ code, n: code.length, ms: Math.round(ms), fast: code.length >= 6 && ms / code.length < 80, p: cache().find(x => x.barcode === code) }); setT('')
  }
  return <Shell perm="pos"><h2>Printer & Scanner</h2>
    <div className="card"><h3 style={{ marginTop: 0 }}>1. Barcode scanner test</h3>
      <div className="muted">Plug in the USB scanner, click the box below and scan any product.</div>
      <input placeholder="Scan here..." value={t} onChange={change} onKeyDown={scan} style={{ width: 320 }} />
      {res && <div style={{ marginTop: 6 }}><b>Scanned: {res.code}</b> ({res.n} characters in {res.ms} ms) — {res.fast ? <span style={{ color: 'green' }}>✔ scanner detected</span> : <span style={{ color: '#c60' }}>this looks like typing by hand</span>}
        <br />{res.p ? <span style={{ color: 'green' }}>✔ Product: {res.p.name} — {rs(res.p.price)} — Stock {res.p.stock}</span> : <span>No product has this barcode yet.</span>}</div>}</div>
    <div className="card"><h3 style={{ marginTop: 0 }}>2. Receipt printer (this computer)</h3>
      <label style={{ display: 'block', margin: '6px 0' }}><input type="checkbox" checked={d.autoPrint} onChange={e => upd({ autoPrint: e.target.checked })} />Print the receipt automatically when a sale is completed</label>
      <label style={{ display: 'block', margin: '6px 0' }}><input type="checkbox" checked={d.autoClose} onChange={e => upd({ autoClose: e.target.checked })} />Close the receipt after printing (ready for the next customer)</label>
      Paper width: <select value={d.width} onChange={e => upd({ width: e.target.value })}><option value="80">80 mm</option><option value="58">58 mm</option></select>
      <button onClick={() => setTest(true)}>🖨 Print test receipt</button></div>
    <div className="card"><h3 style={{ marginTop: 0 }}>One-time setup for direct printing (no print window)</h3>
      <ol style={{ lineHeight: 1.9 }}>
        <li>Install the receipt printer driver on this Windows computer. Open <b>Settings → Printers & scanners</b>, choose the receipt printer and click <b>Set as default</b>. In its printing preferences pick the paper size <b>80mm roll</b> (or 58mm).</li>
        <li>Close all Chrome windows. Right-click your Chrome shortcut → <b>Properties</b>. In <b>Target</b> add a space and <b>--kiosk-printing</b> at the very end, like this:<br />
          <code>"C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk-printing</code></li>
        <li>Always open the software with this shortcut at <b>http://localhost:3000</b>. Now every receipt goes straight to the receipt printer without any popup.</li>
        <li>The USB scanner needs no setup: it works like a keyboard and sends Enter after each scan. Keep both the scanner and the printer plugged in - there is nothing to reconnect.</li>
        <li>Press <b>Print test receipt</b> above to confirm.</li></ol>
      <div className="muted">Note: with --kiosk-printing every print in that Chrome goes straight to the default printer. For barcode label sheets or PDFs, open the software in a normal Chrome window.</div></div>
    {test && <ReceiptModal sale={sample} auto onClose={() => setTest(false)} />}
  </Shell>
}
