import JsBarcode from 'jsbarcode'
// Mart ka apna EAN-13 barcode (200 se shuru, check digit ke saath) - kisi bhi scanner se scan hota hai
export const ean13 = () => {
  const b = '200' + String(Math.floor(Math.random() * 1e9)).padStart(9, '0'); let s = 0
  for (let i = 0; i < 12; i++) s += +b[i] * (i % 2 ? 3 : 1)
  return b + ((10 - s % 10) % 10)
}
export function draw(svg, code, o = {}) {
  const opt = { height: 50, fontSize: 14, margin: 4, width: 2, ...o }
  const fmt = /^\d{13}$/.test(code) ? 'EAN13' : /^\d{12}$/.test(code) ? 'UPC' : 'CODE128'
  try { JsBarcode(svg, code, { ...opt, format: fmt }) } catch { JsBarcode(svg, code, { ...opt, format: 'CODE128' }) }
  const w = parseFloat(svg.getAttribute('width')), h = parseFloat(svg.getAttribute('height'))
  if (w && h) { svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.removeAttribute('width'); svg.removeAttribute('height') }
}
