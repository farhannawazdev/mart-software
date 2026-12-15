export const today = () => new Date().toLocaleDateString('en-CA')
export const rs = n => 'Rs ' + Number(n || 0).toLocaleString()
export const range = (from, to) => [new Date(from + 'T00:00:00').toISOString(), new Date(new Date(to + 'T00:00:00').getTime() + 864e5).toISOString()]
export const addDays = (d, n) => new Date(new Date(d + 'T00:00:00').getTime() + n * 864e5).toLocaleDateString('en-CA')
export const monthStart = () => today().slice(0, 8) + '01'
export const hint = m => /schema cache|could not find|does not exist/i.test(m || '') ? m + ' - The database is not fully set up. Open "System Check" in the menu and follow the steps.' : m
export const beep = (ok = true) => { try { const c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(); o.connect(c.destination); o.frequency.value = ok ? 1100 : 300; o.start(); setTimeout(() => { o.stop(); c.close() }, ok ? 90 : 300) } catch { } }
