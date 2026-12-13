import { sb } from './supabase'
const g = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const s = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { if (k === 'pcache') { try { localStorage.setItem(k, JSON.stringify(v.map(({ image, ...r }) => r))) } catch { } } } }
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
export const getQ = () => g('queue', [])
export const cache = () => g('pcache', [])
export const localSales = () => g('lsales', {})
export const cachedMe = () => g('me', null)
export const saveMe = p => s('me', p)
const push = op => { s('queue', [...getQ(), { ...op, id: uid() }]); dispatchEvent(new Event('qchange')) }
// Net chal raha ho aur koi pending entry na ho to products ka local cache server se refresh hota hai
export async function refreshCache() {
  if (!navigator.onLine || getQ().length) return
  const { data, error } = await sb.from('products').select('*').order('name')
  if (!error && data) s('pcache', JSON.stringify(data).length > 3500000 ? data.map(({ image, ...r }) => r) : data)
}
export function adjustCache(items) { s('pcache', cache().map(p => { const i = items.find(x => x.b === p.barcode); return i ? { ...p, stock: p.stock - i.qty } : p })) }
export function applyProduct(row, qty) {
  const c = cache(), has = c.find(p => p.barcode === row.barcode)
  s('pcache', has ? c.map(p => p.barcode === row.barcode ? { ...p, ...row, stock: p.stock + qty } : p) : [...c, { ...row, id: row.barcode, stock: qty }])
}
export function productLocal(row, qty) { push({ t: 'product', row, qty }); applyProduct(row, qty) }
export function expenseLocal(row) { push({ t: 'expense', row }) }
export function saleLocal(cart, disc, cid) {
  const items = cart.map(i => ({ id: i.id, b: i.barcode, qty: i.qty, price: i.price, cost: i.cost, name: i.name }))
  const n = g('lcount', 0) + 1; s('lcount', n)
  const sale = { id: 'L' + cid, number: 'LOC-' + n, created_at: new Date().toISOString(), cashier_name: (cachedMe() || {}).name, discount: disc, sale_items: items, local: true,
    total: items.reduce((a, i) => a + i.price * i.qty, 0) - disc }
  s('lsales', { ...localSales(), [sale.id]: sale })
  push({ t: 'sale', cid, items, disc, ts: sale.created_at })
  adjustCache(items)
  return sale.id
}
export function lowCheck(barcodes) {
  const low = cache().filter(p => barcodes.includes(p.barcode) && p.stock <= p.low_stock)
  if (low.length) dispatchEvent(new CustomEvent('lowstock', { detail: low.map(p => `${p.name}: sirf ${p.stock} bachay`) }))
}
let busy = false
// Ek click: saari local entries online upload, phir local data saaf
export async function sync() {
  if (busy || !navigator.onLine) return { done: 0, err: '' }
  busy = true; let done = 0, err = ''
  for (const op of getQ()) {
    let error = null
    if (op.t === 'sale') ({ error } = await sb.rpc('create_sale', { items: op.items, disc: op.disc, cid: op.cid, ts: op.ts, frc: true }))
    else if (op.t === 'product') ({ error } = await sb.rpc('upsert_product', { b: op.row.barcode, n: op.row.name, c: op.row.cost, pr: op.row.price, ls: op.row.low_stock, qty: op.qty, cat: op.row.category || null, sh: op.row.shelf || null, img: op.row.image || null }))
    else ({ error } = await sb.from('expenses').insert(op.row))
    if (error) { err = error.message; break }
    s('queue', getQ().filter(x => x.id !== op.id)); done++
    if (op.t === 'sale') { const l = localSales(); delete l['L' + op.cid]; s('lsales', l) }
  }
  busy = false
  if (!getQ().length) { localStorage.removeItem('lsales'); await refreshCache() }
  dispatchEvent(new Event('qchange'))
  return { done, err }
}
