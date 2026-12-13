import { createClient } from '@supabase/supabase-js'
export const dynamic = 'force-dynamic'
const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } })
export async function GET() { const k = process.env.SUPABASE_SECRET_KEY; return J({ hasKey: !!k && !k.startsWith('PASTE') }) }
export async function POST(req) {
  const key = process.env.SUPABASE_SECRET_KEY
  if (!key || key.startsWith('PASTE')) return J({ error: 'SUPABASE_SECRET_KEY is missing in .env.local. Paste your Supabase secret key there, then stop and restart npm run dev.' }, 500)
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const token = (req.headers.get('authorization') || '').replace('Bearer ', '')
  const { data: u } = await admin.auth.getUser(token)
  if (!u || !u.user) return J({ error: 'Please log in first' }, 401)
  const { data: me } = await admin.from('profiles').select('role').eq('id', u.user.id).single()
  if (!me || me.role !== 'admin') return J({ error: 'Only the Super Admin can do this' }, 403)
  const b = await req.json()
  if (b.action === 'create') {
    const { data, error } = await admin.auth.admin.createUser({ email: b.email, password: b.password, email_confirm: true })
    if (error) return J({ error: error.message }, 400)
    const { error: e2 } = await admin.from('profiles').upsert({ id: data.user.id, name: b.name, email: b.email, phone: b.phone || null, role: b.role || 'cashier', permissions: b.permissions || ['pos', 'sales'] })
    return e2 ? J({ error: e2.message }, 400) : J({ ok: true })
  }
  if (b.action === 'password') {
    const { error } = await admin.auth.admin.updateUserById(b.id, { password: b.password })
    return error ? J({ error: error.message }, 400) : J({ ok: true })
  }
  if (b.action === 'delete') {
    if (b.id === u.user.id) return J({ error: 'You cannot delete your own account' }, 400)
    const { error } = await admin.auth.admin.deleteUser(b.id)
    return error ? J({ error: error.message }, 400) : J({ ok: true })
  }
  return J({ error: 'Invalid request' }, 400)
}
