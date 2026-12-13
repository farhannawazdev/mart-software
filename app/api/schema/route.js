import fs from 'fs'
import path from 'path'
export const dynamic = 'force-dynamic'
export async function GET() {
  const t = fs.readFileSync(path.join(process.cwd(), 'supabase', 'schema.sql'), 'utf8')
  return new Response(t, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
