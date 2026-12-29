// Respostas simuladas da Meta, usadas pelos testes do coletor e pelo teste do banco.
export const TOKEN_PAGINA = 'EAAtokenDaPagina1234567890';
export const TOKEN_THREADS = 'THtokenDoThreads1234567890';
export const TOKEN_THREADS_BANCO = 'THtokenGuardadoNoBanco123456';
export const TOKEN_THREADS_NOVO = 'THtokenRenovadoDoThreads123456';
export const CHAVE = 'sublu_coletor_' + 'a'.repeat(64);

function resposta(status, corpo) {
  return { ok: status >= 200 && status < 300, status, json: async () => corpo, text: async () => JSON.stringify(corpo) };
}

// Monta um fetch falso a partir de um mapa "caminho" -> corpo (ou função que devolve [status, corpo]).
// O terceiro parâmetro simula a credencial guardada no banco: um objeto { 'threads-token': token }
// que o get lê e o set atualiza, igual à tabela social_coletor_credenciais.
export function fetchFalso(rotas, gravados = [], credenciais = null) {
  return async (url, opts) => {
    const u = new URL(url);
    // debug_token existe nas duas APIs: separa pela máquina (graph.facebook.com ou graph.threads.com)
    if (u.pathname.endsWith('/debug_token') && u.hostname === 'graph.facebook.com') {
      const r = rotas['fb:debug_token'] ?? { data: { is_valid: true, expires_at: 0, data_access_expires_at: 0 } };
      const [status, corpo] = typeof r === 'function' ? r(u) : [200, r];
      return resposta(status, corpo);
    }
    if (u.pathname.endsWith('/rpc/coletor_social_save')) {
      gravados.push(JSON.parse(opts.body));
      return resposta(200, { ok: true });
    }
    if (u.pathname.endsWith('/rpc/coletor_credencial_get')) {
      return resposta(200, credenciais ? (credenciais['threads-token'] ?? null) : null);
    }
    if (u.pathname.endsWith('/rpc/coletor_credencial_set')) {
      const corpo = JSON.parse(opts.body);
      if (credenciais) credenciais[corpo.p_nome] = corpo.p_valor;
      return resposta(200, { ok: true });
    }
    const chave = u.pathname.replace(/^\/v\d+\.\d+\//, '').replace(/^\//, '');
    const r = rotas[chave];
    if (r === undefined) return resposta(400, { error: { message: `rota não simulada: ${chave}`, code: 100 } });
    const [status, corpo] = typeof r === 'function' ? r(u) : [200, r];
    return resposta(status, corpo);
  };
}

export const IG = {
  '178': { username: 'poscreditoapp', followers_count: 1520, follows_count: 40, media_count: 61 },
  '178/insights': { data: [
    { name: 'views', total_value: { value: 9800 } },
    { name: 'reach', total_value: { value: 4100 } },
    { name: 'profile_links_taps', total_value: { value: 33 } },
  ] },
  '178/media': { data: [
    { id: 'm1', caption: 'Tem cena pós-créditos?\n\nLink na bio', media_type: 'VIDEO', media_product_type: 'REELS', permalink: 'https://www.instagram.com/reel/abc/', timestamp: '2026-12-22T21:00:00+0000', like_count: 120, comments_count: 9 },
    { id: 'm2', caption: 'Carrossel', media_type: 'CAROUSEL_ALBUM', media_product_type: 'FEED', permalink: 'https://www.instagram.com/p/def/', timestamp: '2026-12-20T21:00:00+0000', like_count: 50, comments_count: 2 },
  ] },
  'm1/insights': { data: [
    { name: 'views', values: [{ value: 5400 }] },
    { name: 'shares', values: [{ value: 31 }] },
    { name: 'saved', values: [{ value: 12 }] },
  ] },
  'm2/insights': () => [400, { error: { message: 'metric views not supported', code: 100 } }],
};

export const FB = {
  '555': { name: 'Pós-Crédito', followers_count: 830, fan_count: 790 },
  '555/insights': { data: [
    { name: 'page_media_view', period: 'day', values: [{ value: 2100, end_time: '2026-12-24T08:00:00+0000' }] },
    { name: 'page_total_media_view_unique', period: 'day', values: [{ value: 900 }] },
  ] },
  '555/posts': { data: [
    { id: '555_1', message: 'Natal com cena extra', created_time: '2026-12-22T22:00:00+0000', permalink_url: 'https://www.facebook.com/poscredito/posts/1', status_type: 'added_video', shares: { count: 4 }, reactions: { summary: { total_count: 77 } }, comments: { summary: { total_count: 5 } } },
  ] },
  '555_1/insights': { data: [{ name: 'post_media_view', period: 'lifetime', values: [{ value: 3300 }] }] },
};

export const TH = {
  '999/threads_insights': (u) => u.searchParams.get('metric') === 'followers_count'
    ? [200, { data: [{ name: 'followers_count', total_value: { value: 210 } }] }]
    : [200, { data: [
      { name: 'views', values: [{ value: 40 }, { value: 25 }] },
      { name: 'clicks', total_value: { value: 6 } },
    ] }],
  '999/threads': { data: [
    { id: 't1', text: 'Cena pós-créditos confirmada', permalink: 'https://www.threads.com/@poscreditoapp/post/x', timestamp: '2026-12-22T20:00:00+0000', media_type: 'TEXT_POST' },
    { id: 't2', media_type: 'REPOST_FACADE' },
  ] },
  't1/insights': { data: [
    { name: 'views', values: [{ value: 700 }] },
    { name: 'likes', values: [{ value: 30 }] },
    { name: 'replies', values: [{ value: 4 }] },
    { name: 'reposts', values: [{ value: 2 }] },
    { name: 'quotes', values: [{ value: 1 }] },
  ] },
  'debug_token': { data: { is_valid: true, expires_at: Math.floor(Date.parse('2027-02-10T00:00:00Z') / 1000), scopes: ['threads_basic', 'threads_manage_insights'] } },
};

export const ENV = {
  VITE_SUPABASE_URL: 'https://fake.supabase.co', VITE_SUPABASE_ANON_KEY: 'anon-chave-publica-123',
  COLETOR_CHAVE: CHAVE, META_PAGE_TOKEN: TOKEN_PAGINA, META_IG_USER_ID: '178', META_PAGE_ID: '555',
  THREADS_TOKEN: TOKEN_THREADS, THREADS_USER_ID: '999', META_APP_ID: '4242', META_APP_SECRET: 'segredoDoApp123456',
};
export const AGORA = new Date('2026-12-24T09:00:00Z'); // 06:00 em São Paulo

