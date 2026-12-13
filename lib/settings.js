import { sb } from './supabase'
export const getSettings = () => { try { return JSON.parse(localStorage.getItem('settings')) || { name: '100 Mart' } } catch { return { name: '100 Mart' } } }
export async function loadSettings() {
  if (!navigator.onLine) return
  const { data } = await sb.from('settings').select('*').eq('id', 1).maybeSingle()
  if (data) { try { localStorage.setItem('settings', JSON.stringify(data)) } catch { } dispatchEvent(new Event('settings')) }
}
