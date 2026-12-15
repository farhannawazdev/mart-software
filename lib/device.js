// Per-computer settings (each counter has its own printer/scanner), stored in this browser
const D = { autoPrint: true, autoClose: true, width: '80' }
export const getDevice = () => { try { return { ...D, ...JSON.parse(localStorage.getItem('device') || '{}') } } catch { return D } }
export const setDevice = v => { try { localStorage.setItem('device', JSON.stringify(v)) } catch { } }
