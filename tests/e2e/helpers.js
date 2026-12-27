// Dados simulados para os testes: TMDB, Supabase, Dublagem Wiki e imagens (nada vai para a internet de verdade).
export const day = (n) => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10)

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="342" height="513"><rect width="342" height="513" fill="#7a2c3e"/></svg>'
const fakeAuth = { access_token: 'a', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, user: { id: 'u1', email: 'teste@exemplo.com' } }

/**
 * Prepara a página com tudo simulado.
 * tmdb(path, url) → objeto JSON (ou undefined para resposta vazia)
 * rows: títulos da lista; db: respostas extras por tabela/função do Supabase ({ nome: json | (req) => json })
 * wiki(url) → JSON da Dublagem Wiki (vale também para a função "dublagem" do Supabase, que repassa para a wiki)
 */
export async function mockApp(page, { tmdb = () => undefined, rows = [], db = {}, wiki = null } = {}) {
  const calls = { upserts: [], rpc: [] }
  const ctx = page.context()
  await ctx.route('https://api.themoviedb.org/**', (r) => {
    const u = new URL(r.request().url())
    r.fulfill({ json: tmdb(u.pathname.replace(/^\/3/, ''), u) ?? { page: 1, total_pages: 1, results: [] } })
  })
  await ctx.route(/image\.tmdb|nocookie|wsrv\.nl/, (r) => r.fulfill({ contentType: 'image/svg+xml', body: SVG }))
  await ctx.route(/themoviedb\.org\/assets|youtube|ingresso\.com/, (r) => r.abort())
  await ctx.route('https://dublagem.fandom.com/**', (r) => (wiki ? r.fulfill({ json: wiki(new URL(r.request().url())) }) : r.fulfill({ json: { query: { pages: [], search: [] } } })))
  await ctx.route('https://fake.supabase.co/**', (r) => {
    const req = r.request(), u = new URL(req.url()), name = u.pathname.split('/').pop(), m = req.method()
    if (u.pathname.endsWith('/auth/v1/user')) return r.fulfill({ json: fakeAuth.user })
    if (u.pathname.includes('/rpc/')) calls.rpc.push({ name, args: JSON.parse(req.postData() || '{}') })
    if (name in db) { const v = db[name]; return r.fulfill({ json: typeof v === 'function' ? v(req, u) : v }) }
    // função "dublagem" (plano B da Dublagem Wiki): responde como a wiki simulada
    if (u.pathname.endsWith('/functions/v1/dublagem')) return r.fulfill({ json: wiki ? wiki(u) : { query: { pages: [], search: [] } } })
    if (name === 'user_titles') {
      if (m === 'GET') return r.fulfill({ json: rows })
      for (const x of [].concat(JSON.parse(req.postData() || '[]'))) { calls.upserts.push(x); const i = rows.findIndex((y) => y.key === x.key); if (i >= 0) rows[i] = { ...rows[i], ...x } }
      return r.fulfill({ status: 201, body: '' })
    }
    r.fulfill({ status: m === 'GET' ? 200 : 201, json: name === 'user_settings' ? null : u.pathname.includes('/rpc/') ? null : [] })
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  return { calls, errors }
}

/** Como quem já fechou o aviso de testadores (ou o teste fechado já acabou): o Início volta a mostrar as boas-vindas para quem está sem conta */
export const semAvisoTestadores = (page) => page.addInitScript(() => localStorage.setItem('poscredito:testadores-fechado', '1'))

/** Entra como usuário de teste (sem tutorial) e abre o caminho pedido */
export async function login(page, path = '/') {
  await page.goto('/#/entrar') // tela de entrada: não carrega o Início sem conta antes de entrar
  await page.evaluate((a) => { localStorage.setItem('sb-fake-auth-token', JSON.stringify(a)); localStorage.setItem('poscredito:tutorial:u1', '1') }, fakeAuth)
  await page.goto('/#' + path)
  await page.reload()
}

/** Título na lista do usuário */
export const title = (type, id, name, status, extra = {}) => ({
  user_id: 'u1', key: `${type}:${id}`, media_type: type, tmdb_id: id, title: name, status, poster_path: '/p.svg',
  updated_at: '2026-11-20T10:00:00Z', genre_ids: [18], ...extra,
})

/** Segurar o dedo (toque de verdade) sobre um elemento */
export async function longPress(page, locator, ms = 800) {
  const box = await locator.boundingBox()
  const cdp = await page.context().newCDPSession(page)
  const pt = { x: box.x + box.width / 2, y: box.y + box.height / 3 }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt] })
  await page.waitForTimeout(ms)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}
