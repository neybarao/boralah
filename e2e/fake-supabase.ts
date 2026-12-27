import type { Page, Route } from '@playwright/test'
import { MOCK_PLACES, MOCK_VISITS } from '../src/lib/mock'

const ADMIN = { id: '00000000-0000-4000-8000-000000000001', email: 'admin@teste.com' }
const OTHER = { id: '00000000-0000-4000-8000-000000000002', email: 'visita@teste.com' }
export const CODE = '123456'

type Row = Record<string, unknown> & { id: string }

/**
 * Supabase simulado: responde às chamadas do app no lugar do servidor, com os
 * dados em memória. Só imita o que o app usa (src/lib/data.ts); qualquer outra
 * chamada responde 501 e derruba o teste pelo erro no console.
 * As regras de segurança do banco (RLS) não são testadas aqui.
 */
export async function fakeSupabase(page: Page) {
  const db = {
    places: structuredClone(MOCK_PLACES) as unknown as Row[],
    visits: structuredClone(MOCK_VISITS) as unknown as Row[],
  }
  /** Tudo que o app gravou, na ordem */
  const writes: { method: string; table: string; id: string | null; body: Record<string, unknown> | null }[] = []
  const uploads: { path: string; size: number }[] = []
  const otpRequests: Record<string, unknown>[] = []
  /** Mensagem de erro que o banco devolve; null = funcionando */
  const fail: { read: string | null; write: string | null } = { read: null, write: null }

  const reply = (route: Route, status: number, body?: unknown) =>
    route.fulfill({
      status,
      headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' },
      contentType: 'application/json',
      body: body === undefined ? '' : JSON.stringify(body),
    })

  await page.route('https://boralah-teste.supabase.co/**', async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const method = req.method()
    const path = url.pathname
    if (method === 'OPTIONS') return reply(route, 200)

    // Login por código
    if (path === '/auth/v1/otp') {
      otpRequests.push(req.postDataJSON())
      return reply(route, 200, {})
    }
    if (path === '/auth/v1/verify') {
      const { email, token } = req.postDataJSON()
      const user = [ADMIN, OTHER].find((u) => u.email === email)
      if (!user || token !== CODE) return reply(route, 403, { code: 'otp_expired', msg: 'Token has expired or is invalid' })
      const part = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url')
      const exp = Math.floor(Date.now() / 1000) + 3600
      return reply(route, 200, {
        access_token: `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: user.id, exp })}.assinatura`,
        token_type: 'bearer',
        expires_in: 3600,
        expires_at: exp,
        refresh_token: 'renovar',
        user: { ...user, aud: 'authenticated', role: 'authenticated' },
      })
    }
    if (path === '/auth/v1/logout') return reply(route, 204)

    // Fotos
    if (path.startsWith('/storage/v1/object/public/fotos/')) {
      return route.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"/>' })
    }
    if (path.startsWith('/storage/v1/object/fotos/') && method === 'POST') {
      uploads.push({ path: path.replace('/storage/v1/object/', ''), size: req.postDataBuffer()?.length ?? 0 })
      return reply(route, 200, { Key: path, Id: 'foto' })
    }

    // Tabelas
    const single = (req.headers()['accept'] ?? '').includes('vnd.pgrst.object')
    if (path === '/rest/v1/admins') {
      const row = url.searchParams.get('user_id') === `eq.${ADMIN.id}` ? { user_id: ADMIN.id } : null
      return reply(route, 200, single ? row : row ? [row] : [])
    }
    const table = path.replace('/rest/v1/', '') as keyof typeof db
    if (!(table in db)) return reply(route, 501, { message: `chamada não prevista: ${method} ${path}` })
    if (method === 'GET') {
      if (fail.read) return reply(route, 400, { message: fail.read })
      const [col, dir] = (url.searchParams.get('order') ?? 'id').split('.')
      const sign = dir === 'desc' ? -1 : 1
      return reply(route, 200, [...db[table]].sort((a, b) => sign * String(a[col]).localeCompare(String(b[col]), 'pt-BR')))
    }

    const id = url.searchParams.get('id')?.replace(/^eq\./, '') ?? null
    const body = method === 'DELETE' ? null : req.postDataJSON()
    writes.push({ method, table, id, body })
    if (fail.write) return reply(route, 400, { message: fail.write })
    if (method === 'POST') {
      const row = { ...body, id: crypto.randomUUID(), created_at: new Date().toISOString() }
      db[table].push(row)
      return reply(route, 201, row)
    }
    // Sem filtro de id, a gravação atingiria a tabela inteira
    if (!id) return reply(route, 400, { message: `${method} sem filtro de id` })
    if (method === 'PATCH') {
      const row = db[table].find((r) => r.id === id)
      return row ? reply(route, 200, Object.assign(row, body)) : reply(route, 406, { message: 'linha não encontrada' })
    }
    db[table] = db[table].filter((r) => r.id !== id)
    if (table === 'places') db.visits = db.visits.filter((v) => v.place_id !== id)
    return reply(route, 204)
  })

  return { writes, uploads, otpRequests, fail, admin: ADMIN.email, other: OTHER.email }
}
