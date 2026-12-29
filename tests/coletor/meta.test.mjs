// Testes do coletor da Meta com respostas simuladas. Não chama a Meta nem o Supabase.
// Rodar: node --test tests/coletor/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ontemEmSP, intervaloDoDia, num, valorDaMetrica, somaDaSerie, urlSegura, semSegredos,
  coletarInstagram, coletarFacebook, coletarThreads, rodar, urlDoSupabase, gravar,
  renovarTokenThreads, prepararTokenThreads,
} from '../../coletor/meta.mjs';

import { TOKEN_PAGINA, TOKEN_THREADS, TOKEN_THREADS_BANCO, TOKEN_THREADS_NOVO, CHAVE, IG, FB, TH, ENV, AGORA, fetchFalso } from './respostas.mjs';

test('ontem em São Paulo, também perto da meia-noite UTC', () => {
  assert.equal(ontemEmSP(AGORA), '2026-12-23');
  assert.equal(ontemEmSP(new Date('2026-12-24T02:00:00Z')), '2026-12-22'); // 23h do dia 23 em SP
  assert.equal(ontemEmSP(new Date('2027-01-01T12:00:00Z')), '2026-12-31');
});

test('intervalo do dia cobre 24 horas a partir da meia-noite de SP', () => {
  const { since, until } = intervaloDoDia('2026-12-23');
  assert.equal(new Date(since * 1000).toISOString(), '2026-12-23T03:00:00.000Z');
  assert.equal(until - since, 86400);
});

test('número que não veio fica null, nunca zero', () => {
  assert.equal(num(undefined), null);
  assert.equal(num(''), null);
  assert.equal(num(-3), null);
  assert.equal(num('12'), 12);
  assert.equal(num(0), 0);
  assert.equal(valorDaMetrica([], 'views'), null);
  assert.equal(valorDaMetrica([{ name: 'views', values: [] }], 'views'), null);
  assert.equal(valorDaMetrica([{ name: 'views', total_value: { value: 5 } }], 'views'), 5);
  assert.equal(somaDaSerie([{ name: 'views', values: [{ value: 2 }, { value: 3 }] }], 'views'), 5);
});

test('só links https e curtos', () => {
  assert.equal(urlSegura('http://x.com'), null);
  assert.equal(urlSegura('javascript:alert(1)'), null);
  assert.equal(urlSegura('https://x.com/' + 'a'.repeat(600)), null);
  assert.equal(urlSegura('https://www.instagram.com/p/x/'), 'https://www.instagram.com/p/x/');
});

test('mensagem de erro nunca leva o token', () => {
  const m = semSegredos(`falhou em https://graph.facebook.com/x?access_token=${TOKEN_PAGINA}&a=1 e ${TOKEN_PAGINA}`, [TOKEN_PAGINA]);
  assert.ok(!m.includes(TOKEN_PAGINA));
  assert.ok(m.length <= 300);
});

test('Instagram: conta, views do dia e posts; métrica que falta vira null e aviso', async () => {
  const d = await coletarInstagram({ fetchFn: fetchFalso(IG), token: TOKEN_PAGINA, igId: '178', dia: '2026-12-23' });
  assert.equal(d.dia, '2026-12-23');
  assert.equal(d.seguidores, 1520);
  assert.equal(d.seguindo, 40);
  assert.equal(d.total_posts, 61);
  assert.equal(d.views, 9800);
  assert.equal(d.raw.toques_no_link, 33);
  assert.equal(d.posts.length, 2);
  assert.deepEqual(
    { id: d.posts[0].id, views: d.posts[0].views, likes: d.posts[0].likes, shares: d.posts[0].shares, saves: d.posts[0].saves, tipo: d.posts[0].raw.tipo },
    { id: 'm1', views: 5400, likes: 120, shares: 31, saves: 12, tipo: 'reel' });
  assert.equal(d.posts[0].raw.legenda, 'Tem cena pós-créditos? Link na bio');
  assert.equal(d.posts[1].views, null);
  assert.equal(d.posts[1].likes, 50);
  assert.equal(d.raw.avisos.length, 1);
});

test('Facebook: seguidores, views da página (page_media_view) e posts', async () => {
  const d = await coletarFacebook({ fetchFn: fetchFalso(FB), token: TOKEN_PAGINA, pageId: '555', dia: '2026-12-23' });
  assert.equal(d.seguidores, 830);
  assert.equal(d.views, 2100);
  assert.equal(d.raw.curtidas_da_pagina, 790);
  assert.deepEqual(
    { views: d.posts[0].views, likes: d.posts[0].likes, comments: d.posts[0].comments, shares: d.posts[0].shares },
    { views: 3300, likes: 77, comments: 5, shares: 4 });
});

test('Threads: views da conta ficam null (são visitas ao perfil); repost de outra pessoa fica de fora', async () => {
  const d = await coletarThreads({ fetchFn: fetchFalso(TH), token: TOKEN_THREADS, userId: '999', dia: '2026-12-23' });
  assert.equal(d.seguidores, 210);
  assert.equal(d.views, null);
  assert.equal(d.raw.visitas_ao_perfil, 65);
  assert.equal(d.raw.cliques_em_links, 6);
  assert.equal(d.posts.length, 1);
  assert.deepEqual(
    { views: d.posts[0].views, likes: d.posts[0].likes, comments: d.posts[0].comments, shares: d.posts[0].shares },
    { views: 700, likes: 30, comments: 4, shares: 3 });
});

test('rodar: grava as três redes com a chave do coletor e nada de token', async () => {
  const gravados = [];
  const linhas = [];
  const r = await rodar({ env: ENV, fetchFn: fetchFalso({ ...IG, ...FB, ...TH }, gravados), agora: AGORA, log: (l) => linhas.push(l) });
  assert.deepEqual(r.redes, { instagram: 'ok', facebook: 'ok', threads: 'ok' });
  assert.deepEqual(gravados.map((g) => g.p_rede), ['instagram', 'facebook', 'threads']);
  for (const g of gravados) {
    assert.equal(g.p_chave, CHAVE);
    assert.equal(g.p_dados.dia, '2026-12-23');
    const texto = JSON.stringify(g);
    assert.ok(!texto.includes(TOKEN_PAGINA) && !texto.includes(TOKEN_THREADS), 'token não pode ir para o banco');
    assert.ok(g.p_dados.posts.length <= 100);
    assert.ok(JSON.stringify(g.p_dados.raw).length < 20000);
  }
  assert.equal(r.avisos.length, 0);
  assert.ok(!linhas.join('\n').includes(TOKEN_PAGINA));
});

test('rodar: rede que falha grava o aviso de falha (sem token) e as outras seguem', async () => {
  const gravados = [];
  const rotas = { ...IG, ...FB, ...TH, '555': () => [400, { error: { message: `Error validating access token ${TOKEN_PAGINA}`, code: 190, error_subcode: 463 } }] };
  const r = await rodar({ env: ENV, fetchFn: fetchFalso(rotas, gravados), agora: AGORA, log: () => {} });
  assert.equal(r.redes.facebook, 'falhou');
  assert.equal(r.redes.instagram, 'ok');
  assert.equal(r.redes.threads, 'ok');
  const falha = gravados.find((g) => g.p_rede === 'facebook');
  assert.ok(falha.p_dados.erro.includes('código 190/463'));
  assert.ok(!falha.p_dados.erro.includes(TOKEN_PAGINA));
  assert.equal(Object.keys(falha.p_dados).length, 1);
});

test('rodar: rede sem Secrets é pulada, sem gravar nada para ela', async () => {
  const gravados = [];
  const env = { ...ENV, THREADS_TOKEN: '', THREADS_USER_ID: '' };
  const r = await rodar({ env, fetchFn: fetchFalso({ ...IG, ...FB }, gravados), agora: AGORA, log: () => {} });
  assert.equal(r.redes.threads, 'pulada');
  assert.deepEqual(gravados.map((g) => g.p_rede), ['instagram', 'facebook']);
});

test('rodar: sem a chave do coletor não roda', async () => {
  await assert.rejects(rodar({ env: { ...ENV, COLETOR_CHAVE: '' }, fetchFn: fetchFalso({}), log: () => {} }), /COLETOR_CHAVE/);
});

test('rodar: token do Threads perto de vencer vira aviso para trocar o Secret, sem mostrar o token', async () => {
  const linhas = [];
  const vence = Math.floor(Date.parse('2026-12-29T09:00:00Z') / 1000); // 5 dias depois de AGORA
  const rotas = { ...IG, ...FB, ...TH, debug_token: { data: { is_valid: true, expires_at: vence } } };
  const r = await rodar({ env: ENV, fetchFn: fetchFalso(rotas), agora: AGORA, log: (l) => linhas.push(l) });
  assert.equal(r.diasTokenThreads, 5);
  assert.equal(r.avisos.length, 1);
  assert.match(r.avisos[0], /THREADS_TOKEN/);
  assert.ok(!linhas.join('\n').includes(TOKEN_THREADS));
});

test('rodar: token do Threads com folga não gera aviso', async () => {
  const r = await rodar({ env: ENV, fetchFn: fetchFalso({ ...IG, ...FB, ...TH }), agora: AGORA, log: () => {} });
  assert.equal(r.diasTokenThreads, 47);
  assert.equal(r.avisos.length, 0);
});

test('rodar: token da Página que não vence não gera aviso; a conferência usa o token do app', async () => {
  let appTokenUsado = null;
  const rotas = { ...IG, ...FB, ...TH, 'fb:debug_token': (u) => { appTokenUsado = u.searchParams.get('access_token'); return [200, { data: { is_valid: true, expires_at: 0, data_access_expires_at: 0 } }]; } };
  const r = await rodar({ env: ENV, fetchFn: fetchFalso(rotas), agora: AGORA, log: () => {} });
  assert.equal(r.diasTokenPagina, null);
  assert.equal(appTokenUsado, '4242|segredoDoApp123456');
  assert.equal(r.avisos.length, 0);
});

test('rodar: acesso aos dados da Página perto de acabar vira aviso para trocar META_PAGE_TOKEN', async () => {
  const linhas = [];
  const fim = Math.floor(Date.parse('2026-12-27T09:00:00Z') / 1000); // 3 dias depois de AGORA
  const rotas = { ...IG, ...FB, ...TH, 'fb:debug_token': { data: { is_valid: true, expires_at: 0, data_access_expires_at: fim } } };
  const r = await rodar({ env: ENV, fetchFn: fetchFalso(rotas), agora: AGORA, log: (l) => linhas.push(l) });
  assert.equal(r.diasTokenPagina, 3);
  assert.equal(r.avisos.length, 1);
  assert.match(r.avisos[0], /META_PAGE_TOKEN/);
  assert.ok(!linhas.join('\n').includes(TOKEN_PAGINA) && !linhas.join('\n').includes('segredoDoApp123456'));
});

test('rodar: token da Página inválido vira aviso de 0 dia', async () => {
  const rotas = { ...IG, ...FB, ...TH, 'fb:debug_token': { data: { is_valid: false } } };
  const r = await rodar({ env: ENV, fetchFn: fetchFalso(rotas), agora: AGORA, log: () => {} });
  assert.equal(r.diasTokenPagina, 0);
  assert.match(r.avisos[0], /META_PAGE_TOKEN/);
});

test('rodar: sem o ID e o segredo do app, a conferência do token da Página é pulada sem erro', async () => {
  const linhas = [];
  const env = { ...ENV, META_APP_ID: '', META_APP_SECRET: '' };
  const r = await rodar({ env, fetchFn: fetchFalso({ ...IG, ...FB, ...TH }), agora: AGORA, log: (l) => linhas.push(l) });
  assert.equal(r.diasTokenPagina, undefined);
  assert.equal(r.avisos.length, 0);
  assert.ok(linhas.some((l) => l.includes('META_APP_SECRET')));
});

test('endereço do Supabase: aceita o Secret com /rest/v1/, barra no final ou espaço', () => {
  const certo = 'https://abc.supabase.co';
  for (const u of [certo, certo + '/', certo + '/rest/v1', certo + '/rest/v1/', ' ' + certo + '/rest/v1/ \n']) {
    assert.equal(urlDoSupabase(u), certo);
  }
});

test('gravar chama /rest/v1/rpc/coletor_social_save uma vez só, mesmo com /rest/v1/ no Secret', async () => {
  const urls = [];
  const fetchFn = async (url, opts) => { urls.push(url); return { ok: true, status: 200, text: async () => '{}', body: opts.body }; };
  await gravar({ fetchFn, supabaseUrl: 'https://abc.supabase.co/rest/v1/', anonKey: ' anon\n', chave: CHAVE + '\n', rede: 'instagram', dados: {} });
  assert.deepEqual(urls, ['https://abc.supabase.co/rest/v1/rpc/coletor_social_save']);
});

test('renovarTokenThreads devolve o token novo da resposta da Meta', async () => {
  const rotas = { refresh_access_token: { access_token: TOKEN_THREADS_NOVO, token_type: 'bearer', expires_in: 5184000 } };
  const novo = await renovarTokenThreads({ fetchFn: fetchFalso(rotas), token: TOKEN_THREADS });
  assert.equal(novo, TOKEN_THREADS_NOVO);
});

test('renovarTokenThreads com a Meta recusando vira erro sem o token na mensagem', async () => {
  const rotas = { refresh_access_token: () => [400, { error: { message: 'token vencido', code: 190 } }] };
  await assert.rejects(renovarTokenThreads({ fetchFn: fetchFalso(rotas), token: TOKEN_THREADS }), (e) => {
    assert.match(e.message, /refresh_access_token/);
    assert.ok(!e.message.includes(TOKEN_THREADS));
    return true;
  });
});

test('rodar: o token do Threads guardado no banco é o usado na coleta, não o do Secret', async () => {
  const credenciais = { 'threads-token': TOKEN_THREADS_BANCO };
  const soDoBanco = (u) => u.searchParams.get('access_token') === TOKEN_THREADS_BANCO
    ? TH['999/threads_insights'](u)
    : [400, { error: { message: 'token errado', code: 190 } }];
  const rotas = { ...IG, ...FB, ...TH, '999/threads_insights': soDoBanco };
  const r = await rodar({ env: ENV, fetchFn: fetchFalso(rotas, [], credenciais), agora: AGORA, log: () => {} });
  assert.equal(r.redes.threads, 'ok');
  assert.equal(r.tokenThreadsRenovado, undefined); // token com 47 dias de folga: sem renovação
  assert.equal(credenciais['threads-token'], TOKEN_THREADS_BANCO);
});

test('rodar: token do Threads com 20 dias para vencer é renovado e o novo fica guardado no banco', async () => {
  const credenciais = {};
  const venceEm20 = Math.floor(AGORA.getTime() / 1000) + 20 * 86400;
  const venceEm60 = Math.floor(AGORA.getTime() / 1000) + 60 * 86400;
  const rotas = {
    ...IG, ...FB, ...TH,
    debug_token: (u) => [200, { data: { is_valid: true, expires_at: u.searchParams.get('access_token') === TOKEN_THREADS_NOVO ? venceEm60 : venceEm20 } }],
    refresh_access_token: { access_token: TOKEN_THREADS_NOVO, token_type: 'bearer', expires_in: 5184000 },
  };
  const r = await rodar({ env: ENV, fetchFn: fetchFalso(rotas, [], credenciais), agora: AGORA, log: () => {} });
  assert.equal(r.redes.threads, 'ok');
  assert.equal(r.tokenThreadsRenovado, true);
  assert.equal(credenciais['threads-token'], TOKEN_THREADS_NOVO);
  assert.equal(r.diasTokenThreads, 60);
  assert.equal(r.avisos.length, 0);
});

test('rodar: token do banco vencido cai para o do Secret, que volta a valer', async () => {
  const credenciais = { 'threads-token': TOKEN_THREADS_BANCO };
  const rotas = {
    ...IG, ...FB, ...TH,
    debug_token: (u) => [200, u.searchParams.get('access_token') === TOKEN_THREADS_BANCO
      ? { data: { is_valid: false } }
      : { data: { is_valid: true, expires_at: Math.floor(Date.parse('2027-02-10T00:00:00Z') / 1000) } }],
  };
  const r = await rodar({ env: ENV, fetchFn: fetchFalso(rotas, [], credenciais), agora: AGORA, log: () => {} });
  assert.equal(r.redes.threads, 'ok');
  assert.equal(r.diasTokenThreads, 47);
  assert.equal(r.avisos.length, 0);
});

test('prepararTokenThreads sem nenhum token devolve null e não chama a Meta', async () => {
  const p = await prepararTokenThreads({ env: { ...ENV, THREADS_TOKEN: '' }, fetchFn: fetchFalso({}), agora: AGORA, log: () => {} });
  assert.deepEqual(p, { token: null, dias: null, renovado: false });
});

test('Facebook sem permissão para ler os posts: grava seguidores e views, posts vazios e o motivo', async () => {
  const semPosts = { ...FB, '555/posts': () => [400, { error: { message: '(#10) This endpoint requires the pages_read_user_content permission', code: 10 } }] };
  const d = await coletarFacebook({ fetchFn: fetchFalso(semPosts), token: TOKEN_PAGINA, pageId: '555', dia: '2026-12-23' });
  assert.equal(d.seguidores, 830);
  assert.equal(d.posts.length, 0);
  assert.ok(d.raw.avisos.some((a) => /posts da página/.test(a) && /pages_read_user_content/.test(a)));
});
