// Coletor diário das redes da Meta (Instagram, Facebook e Threads) para o painel do Sublu.
// Roda no GitHub Actions (.github/workflows/coletor-meta.yml). Os tokens ficam só nos Secrets do
// GitHub e nunca vão para o app. No banco, grava só pela função coletor_social_save, com a chave
// do coletor (fonte "api_meta"), que só aceita incluir números. Única exceção: o token do
// Threads, que vale 60 dias e precisa se renovar sozinho, fica guardado no banco depois da
// primeira renovação (tabela social_coletor_credenciais, fechada, só acessível com a mesma
// chave do coletor); o Secret THREADS_TOKEN é a semente e a reserva dele.
// Quando uma rede falha, grava o aviso de falha, para o painel mostrar o alerta em vez de um zero.

export const GRAPH = 'https://graph.facebook.com/v27.0';
export const THREADS = 'https://graph.threads.com/v1.0';
const MAX_POSTS = 25;

// Dia de ontem no horário de São Paulo, no formato AAAA-MM-DD. A coleta roda de madrugada e
// grava a fotografia do fim de ontem.
export function ontemEmSP(agora = new Date()) {
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(agora);
  const d = new Date(hoje + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

// Intervalo do dia em segundos Unix (início e fim do dia em São Paulo, UTC-3).
export function intervaloDoDia(dia) {
  const inicio = Math.floor(Date.parse(dia + 'T00:00:00-03:00') / 1000);
  return { since: inicio, until: inicio + 86400 };
}

// Número inteiro e não negativo, ou null. Nunca transforma "não veio" em zero.
export function num(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}

// Valor de uma métrica de insights, venha como total_value ou como série (pega o último valor).
export function valorDaMetrica(lista, nome) {
  const m = (lista || []).find((x) => x && x.name === nome);
  if (!m) return null;
  if (m.total_value && m.total_value.value !== undefined) return num(m.total_value.value);
  const vals = Array.isArray(m.values) ? m.values : [];
  return vals.length ? num(vals[vals.length - 1].value) : null;
}

// Soma de uma métrica em série (por exemplo, views diárias do perfil do Threads).
export function somaDaSerie(lista, nome) {
  const m = (lista || []).find((x) => x && x.name === nome);
  if (!m) return null;
  if (m.total_value && m.total_value.value !== undefined) return num(m.total_value.value);
  const vals = (Array.isArray(m.values) ? m.values : []).map((x) => num(x.value)).filter((x) => x !== null);
  return vals.length ? vals.reduce((a, b) => a + b, 0) : null;
}

export function urlSegura(u) {
  return typeof u === 'string' && u.startsWith('https://') && u.length <= 500 ? u : null;
}

function texto(t, max = 140) {
  if (typeof t !== 'string') return null;
  const limpo = t.replace(/\s+/g, ' ').trim();
  if (!limpo) return null;
  return limpo.length > max ? limpo.slice(0, max - 1) + '…' : limpo;
}

// Tira o token de qualquer mensagem antes de ela ir para o log ou para o banco.
export function semSegredos(msg, segredos) {
  let m = String(msg || 'falhou');
  for (const s of segredos) if (s && s.length >= 8) m = m.split(s).join('***');
  return m.replace(/access_token=[^&\s]+/g, 'access_token=***').slice(0, 300);
}

export class ErroDaMeta extends Error {}

// Chama a API da Meta. O token vai como parâmetro, como a documentação mostra; a URL nunca
// entra na mensagem de erro.
export async function pedir(fetchFn, base, caminho, params, token) {
  const q = new URLSearchParams({ ...params, access_token: token });
  let r;
  try {
    r = await fetchFn(`${base}/${caminho}?${q}`);
  } catch (e) {
    throw new ErroDaMeta('sem conexão com a Meta (' + (e && e.name ? e.name : 'erro') + ')');
  }
  let corpo = null;
  try {
    corpo = await r.json();
  } catch {
    corpo = null;
  }
  if (!r.ok || !corpo || corpo.error) {
    const e = corpo && corpo.error ? corpo.error : {};
    const codigo = e.code ? ` (código ${e.code}${e.error_subcode ? '/' + e.error_subcode : ''})` : '';
    throw new ErroDaMeta(`${caminho.split('/')[1] || caminho}: ${e.message || 'resposta ' + r.status}${codigo}`);
  }
  return corpo;
}

// Um pedido que pode falhar sem derrubar a rede inteira (por exemplo, uma métrica que a Meta
// ainda não libera para um tipo de post). Guarda o motivo em avisos.
async function talvez(avisos, nome, fn) {
  try {
    return await fn();
  } catch (e) {
    avisos.push(`${nome}: ${e.message}`.slice(0, 200));
    return null;
  }
}

// ---------- Instagram (login do Facebook, conta profissional ligada à Página) ----------
export async function coletarInstagram({ fetchFn, token, igId, dia }) {
  const avisos = [];
  const conta = await pedir(fetchFn, GRAPH, igId, { fields: 'username,followers_count,follows_count,media_count' }, token);
  const { since, until } = intervaloDoDia(dia);
  const ins = await talvez(avisos, 'insights da conta', () =>
    pedir(fetchFn, GRAPH, `${igId}/insights`, {
      metric: 'views,reach,profile_links_taps,total_interactions,follows_and_unfollows',
      period: 'day', metric_type: 'total_value', since, until,
    }, token));
  const lista = ins ? ins.data : [];
  const midias = await pedir(fetchFn, GRAPH, `${igId}/media`, {
    fields: 'id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count',
    limit: MAX_POSTS,
  }, token);
  const posts = [];
  for (const m of (midias.data || []).slice(0, MAX_POSTS)) {
    if (!m || !m.id) continue;
    const mi = await talvez(avisos, `insights do post ${m.id}`, () =>
      pedir(fetchFn, GRAPH, `${m.id}/insights`, { metric: 'views,reach,shares,saved' }, token));
    const d = mi ? mi.data : [];
    posts.push({
      id: String(m.id),
      url: urlSegura(m.permalink),
      publicado_em: m.timestamp || null,
      views: valorDaMetrica(d, 'views'),
      likes: num(m.like_count),
      comments: num(m.comments_count),
      shares: valorDaMetrica(d, 'shares'),
      saves: valorDaMetrica(d, 'saved'),
      raw: { legenda: texto(m.caption), tipo: m.media_product_type === 'REELS' ? 'reel' : (m.media_type || '').toLowerCase() || null },
    });
  }
  return {
    dia,
    seguidores: num(conta.followers_count),
    seguindo: num(conta.follows_count),
    total_posts: num(conta.media_count),
    views: valorDaMetrica(lista, 'views'),
    raw: {
      alcance: valorDaMetrica(lista, 'reach'),
      toques_no_link: valorDaMetrica(lista, 'profile_links_taps'),
      interacoes: valorDaMetrica(lista, 'total_interactions'),
      avisos: avisos.slice(0, 10),
    },
    posts,
  };
}

// ---------- Página do Facebook ----------
export async function coletarFacebook({ fetchFn, token, pageId, dia }) {
  const avisos = [];
  const pagina = await pedir(fetchFn, GRAPH, pageId, { fields: 'name,followers_count,fan_count' }, token);
  const { since, until } = intervaloDoDia(dia);
  const ins = await talvez(avisos, 'insights da página', () =>
    pedir(fetchFn, GRAPH, `${pageId}/insights`, {
      metric: 'page_media_view,page_total_media_view_unique,page_post_engagements',
      period: 'day', since, until,
    }, token));
  const lista = ins ? ins.data : [];
  // Os posts pedem a permissão pages_read_user_content. Sem ela, a Página ainda grava seguidores e
  // views, os posts ficam de fora e o motivo vai em avisos.
  const lidos = await talvez(avisos, 'posts da página', () => pedir(fetchFn, GRAPH, `${pageId}/posts`, {
    fields: 'id,message,created_time,permalink_url,status_type,shares,reactions.summary(total_count).limit(0),comments.summary(total_count).limit(0)',
    limit: MAX_POSTS,
  }, token));
  const posts = [];
  for (const p of ((lidos && lidos.data) || []).slice(0, MAX_POSTS)) {
    if (!p || !p.id) continue;
    const pi = await talvez(avisos, `insights do post ${p.id}`, () =>
      pedir(fetchFn, GRAPH, `${p.id}/insights`, { metric: 'post_media_view' }, token));
    posts.push({
      id: String(p.id),
      url: urlSegura(p.permalink_url),
      publicado_em: p.created_time || null,
      views: valorDaMetrica(pi ? pi.data : [], 'post_media_view'),
      likes: num(p.reactions && p.reactions.summary ? p.reactions.summary.total_count : null),
      comments: num(p.comments && p.comments.summary ? p.comments.summary.total_count : null),
      shares: num(p.shares ? p.shares.count : null),
      saves: null,
      raw: { legenda: texto(p.message), tipo: p.status_type || null },
    });
  }
  return {
    dia,
    seguidores: num(pagina.followers_count ?? pagina.fan_count),
    views: valorDaMetrica(lista, 'page_media_view'),
    raw: {
      alcance: valorDaMetrica(lista, 'page_total_media_view_unique'),
      interacoes: valorDaMetrica(lista, 'page_post_engagements'),
      curtidas_da_pagina: num(pagina.fan_count),
      avisos: avisos.slice(0, 10),
    },
    posts,
  };
}

// ---------- Threads ----------
// As views da conta no Threads são visitas ao perfil, não views dos posts. Por isso ficam em
// raw.visitas_ao_perfil, e as views do painel vêm só dos posts.
export async function coletarThreads({ fetchFn, token, userId, dia }) {
  const avisos = [];
  const seg = await pedir(fetchFn, THREADS, `${userId}/threads_insights`, { metric: 'followers_count' }, token);
  const { since, until } = intervaloDoDia(dia);
  const ins = await talvez(avisos, 'insights da conta', () =>
    pedir(fetchFn, THREADS, `${userId}/threads_insights`, { metric: 'views,likes,replies,reposts,quotes,clicks', since, until }, token));
  const lista = ins ? ins.data : [];
  const lidos = await pedir(fetchFn, THREADS, `${userId}/threads`, {
    fields: 'id,text,permalink,timestamp,media_type,is_quote_post', limit: MAX_POSTS,
  }, token);
  const posts = [];
  for (const t of (lidos.data || []).slice(0, MAX_POSTS)) {
    if (!t || !t.id || t.media_type === 'REPOST_FACADE') continue;
    const ti = await talvez(avisos, `insights do post ${t.id}`, () =>
      pedir(fetchFn, THREADS, `${t.id}/insights`, { metric: 'views,likes,replies,reposts,quotes,shares' }, token));
    const d = ti ? ti.data : [];
    const reposts = valorDaMetrica(d, 'reposts');
    const quotes = valorDaMetrica(d, 'quotes');
    posts.push({
      id: String(t.id),
      url: urlSegura(t.permalink),
      publicado_em: t.timestamp || null,
      views: valorDaMetrica(d, 'views'),
      likes: valorDaMetrica(d, 'likes'),
      comments: valorDaMetrica(d, 'replies'),
      shares: reposts === null && quotes === null ? valorDaMetrica(d, 'shares') : (reposts || 0) + (quotes || 0),
      saves: null,
      raw: { legenda: texto(t.text), tipo: (t.media_type || '').toLowerCase() || null },
    });
  }
  return {
    dia,
    seguidores: valorDaMetrica(seg.data, 'followers_count'),
    views: null,
    raw: {
      visitas_ao_perfil: somaDaSerie(lista, 'views'),
      cliques_em_links: valorDaMetrica(lista, 'clicks'),
      avisos: avisos.slice(0, 10),
    },
    posts,
  };
}

// Quantos dias faltam para o token do Threads vencer (ele vale 60 dias). Só lê, não troca nada:
// quem renova é prepararTokenThreads, que guarda o token novo no banco (o GitHub Actions não
// consegue trocar o Secret sozinho).
export async function diasDoTokenThreads({ fetchFn, token, agora = new Date() }) {
  try {
    const r = await pedir(fetchFn, THREADS, 'debug_token', { input_token: token }, token);
    const d = r.data || {};
    if (d.is_valid === false) return 0;
    if (!d.expires_at) return null; // 0 ou ausente: a Meta não informou validade
    return Math.floor((d.expires_at * 1000 - agora.getTime()) / 86400000);
  } catch {
    return null;
  }
}

// Quantos dias faltam para o token da Página parar de funcionar. Ele costuma não vencer, mas o
// acesso aos dados do app pode ter data (data_access_expires_at). A Meta só deixa consultar isso
// com o token do próprio app (ID|segredo), por isso esta conferência precisa de META_APP_ID e
// META_APP_SECRET. Devolve null quando não dá para saber.
export async function diasDoTokenPagina({ fetchFn, token, appToken, agora = new Date() }) {
  try {
    const r = await pedir(fetchFn, GRAPH, 'debug_token', { input_token: token }, appToken);
    const d = r.data || {};
    if (d.is_valid === false) return 0;
    const datas = [d.expires_at, d.data_access_expires_at].filter((x) => Number(x) > 0).map(Number);
    if (!datas.length) return null; // nenhuma data: não vence
    return Math.floor((Math.min(...datas) * 1000 - agora.getTime()) / 86400000);
  } catch {
    return null;
  }
}

// Endereço base do Supabase, igual ao app (src/config.js): aceita o Secret com /rest/v1/ ou barra
// no final, que senão vira /rest/v1/rest/v1/... e o banco responde 404 (PGRST125).
export function urlDoSupabase(u) {
  return String(u || '').trim().replace(/\/(rest|auth)\/v1\/?.*$/, '').replace(/\/+$/, '');
}

// Grava no Supabase pela função do coletor. Só a anon key e a chave do coletor saem daqui.
export async function gravar({ fetchFn, supabaseUrl, anonKey, chave, rede, dados }) {
  const anon = String(anonKey || '').trim();
  const r = await fetchFn(`${urlDoSupabase(supabaseUrl)}/rest/v1/rpc/coletor_social_save`, {
    method: 'POST',
    headers: { apikey: anon, Authorization: `Bearer ${anon}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_chave: String(chave || '').trim(), p_rede: rede, p_dados: dados }),
  });
  const corpo = await r.text();
  if (!r.ok) throw new Error(`banco recusou ${rede}: ${r.status} ${corpo.slice(0, 200)}`);
  return corpo;
}

// ---------- Token do Threads: renovação automática com o token guardado no banco ----------
// Renovar devolve um token novo e o GitHub Actions não troca Secret sozinho, então o token
// vigente do Threads mora no Supabase (funções coletor_credencial_get/set, só com a chave do
// coletor; SQL em supabase/coletor-threads-token.sql). O Secret THREADS_TOKEN é a semente
// (primeira vez) e a reserva: se o token do banco morrer, um token novo no Secret volta a ser
// usado. Renovar só funciona com o token valendo e com mais de 24 horas de vida; renovar quando
// faltam 30 dias ou menos para vencer garante as duas coisas e ainda deixa folga de sobra.
const NOME_TOKEN_THREADS = 'threads-token';
const RENOVA_QUANDO_FALTAM = 30;

async function chamarFuncaoDoColetor({ fetchFn, supabaseUrl, anonKey }, nome, corpo) {
  const anon = String(anonKey || '').trim();
  const r = await fetchFn(`${urlDoSupabase(supabaseUrl)}/rest/v1/rpc/${nome}`, {
    method: 'POST',
    headers: { apikey: anon, Authorization: `Bearer ${anon}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo),
  });
  const textoResposta = await r.text();
  if (!r.ok) throw new Error(`banco recusou ${nome}: ${r.status} ${textoResposta.slice(0, 200)}`);
  try {
    return JSON.parse(textoResposta);
  } catch {
    return null;
  }
}

export async function lerTokenThreadsDoBanco({ fetchFn, supabaseUrl, anonKey, chave }) {
  const v = await chamarFuncaoDoColetor({ fetchFn, supabaseUrl, anonKey }, 'coletor_credencial_get', {
    p_chave: String(chave || '').trim(), p_nome: NOME_TOKEN_THREADS,
  });
  return typeof v === 'string' && v.length >= 20 ? v : null;
}

export async function gravarTokenThreadsNoBanco({ fetchFn, supabaseUrl, anonKey, chave, token }) {
  return chamarFuncaoDoColetor({ fetchFn, supabaseUrl, anonKey }, 'coletor_credencial_set', {
    p_chave: String(chave || '').trim(), p_nome: NOME_TOKEN_THREADS, p_valor: token,
  });
}

// Troca o token do Threads por outro de 60 dias (endpoint de renovação da Meta, sem versão na
// URL, como no passo a passo de docs/coletor-meta.md).
export async function renovarTokenThreads({ fetchFn, token }) {
  const q = new URLSearchParams({ grant_type: 'th_refresh_token', access_token: token });
  let r;
  try {
    r = await fetchFn(`https://graph.threads.com/refresh_access_token?${q}`);
  } catch (e) {
    throw new ErroDaMeta('sem conexão com a Meta (' + (e && e.name ? e.name : 'erro') + ')');
  }
  let corpo = null;
  try {
    corpo = await r.json();
  } catch {
    corpo = null;
  }
  if (!r.ok || !corpo || corpo.error || !corpo.access_token) {
    const e = corpo && corpo.error ? corpo.error : {};
    throw new ErroDaMeta(`refresh_access_token: ${e.message || 'resposta ' + r.status}${e.code ? ` (código ${e.code})` : ''}`);
  }
  return corpo.access_token;
}

// Escolhe o token do Threads que vale agora (o do banco primeiro, o do Secret como reserva) e
// renova quando ele já passou da metade da vida, gravando o novo no banco. Devolve
// { token, dias, renovado }. Nada aqui derruba a coleta: qualquer falha cai para o melhor token
// disponível, e o aviso de 7 dias em rodar() continua como rede de segurança.
export async function prepararTokenThreads({ env, fetchFn, agora = new Date(), log = console.log }) {
  const base = { fetchFn, supabaseUrl: env.VITE_SUPABASE_URL, anonKey: env.VITE_SUPABASE_ANON_KEY, chave: env.COLETOR_CHAVE };
  const doSecret = String(env.THREADS_TOKEN || '').trim() || null;
  let doBanco = null;
  try {
    doBanco = await lerTokenThreadsDoBanco(base);
  } catch {
    doBanco = null; // banco fora do ar ou SQL novo ainda não aplicado: segue com o Secret
  }
  const candidatos = [...new Set([doBanco, doSecret].filter(Boolean))];
  if (!candidatos.length) return { token: null, dias: null, renovado: false };
  let token = candidatos[0];
  let dias = await diasDoTokenThreads({ fetchFn, token, agora });
  if (dias === 0 && candidatos.length > 1) {
    const diasReserva = await diasDoTokenThreads({ fetchFn, token: candidatos[1], agora });
    if (diasReserva !== 0) {
      token = candidatos[1];
      dias = diasReserva;
      log('threads: o token guardado no banco não vale mais; usando o do Secret THREADS_TOKEN');
    }
  }
  let renovado = false;
  if (dias !== null && dias > 0 && dias <= RENOVA_QUANDO_FALTAM) {
    try {
      const novo = await renovarTokenThreads({ fetchFn, token });
      await gravarTokenThreadsNoBanco({ ...base, token: novo });
      token = novo;
      renovado = true;
      dias = await diasDoTokenThreads({ fetchFn, token, agora });
      log('threads: token renovado por mais 60 dias e guardado no banco');
    } catch (e) {
      log(`threads: não consegui renovar o token (${semSegredos(e.message, [token])}); sigo com o atual`);
    }
  }
  return { token, dias, renovado };
}

const REDES = [
  { rede: 'instagram', precisa: ['META_PAGE_TOKEN', 'META_IG_USER_ID'], coletar: (env, fetchFn, dia) => coletarInstagram({ fetchFn, token: env.META_PAGE_TOKEN, igId: env.META_IG_USER_ID, dia }) },
  { rede: 'facebook', precisa: ['META_PAGE_TOKEN', 'META_PAGE_ID'], coletar: (env, fetchFn, dia) => coletarFacebook({ fetchFn, token: env.META_PAGE_TOKEN, pageId: env.META_PAGE_ID, dia }) },
  { rede: 'threads', precisa: ['THREADS_TOKEN', 'THREADS_USER_ID'], coletar: (env, fetchFn, dia) => coletarThreads({ fetchFn, token: env.THREADS_TOKEN, userId: env.THREADS_USER_ID, dia }) },
];

// Roda as três redes. Uma rede sem Secrets é pulada (o painel mostra "sem coleta").
// Uma rede que falha grava o aviso de falha. Devolve o resumo, para o log e para os testes.
export async function rodar({ env, fetchFn = fetch, agora = new Date(), log = console.log }) {
  for (const k of ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'COLETOR_CHAVE']) {
    if (!env[k]) throw new Error(`falta o Secret ${k}`);
  }
  const segredos = [env.META_PAGE_TOKEN, env.THREADS_TOKEN, env.COLETOR_CHAVE, env.VITE_SUPABASE_ANON_KEY, env.META_APP_SECRET];
  const dia = ontemEmSP(agora);
  const base = { fetchFn, supabaseUrl: env.VITE_SUPABASE_URL, anonKey: env.VITE_SUPABASE_ANON_KEY, chave: env.COLETOR_CHAVE };
  const resumo = { dia, redes: {}, avisos: [] };
  // O token do Threads pode morar no banco (renovação automática): resolve antes de coletar,
  // para a coleta já usar o token vigente mesmo sem Secret novo.
  const envEfetivo = { ...env };
  let prepThreads = null;
  if (env.THREADS_USER_ID) {
    prepThreads = await prepararTokenThreads({ env, fetchFn, agora, log });
    if (prepThreads.token) {
      envEfetivo.THREADS_TOKEN = prepThreads.token;
      segredos.push(prepThreads.token);
    }
    if (prepThreads.renovado) resumo.tokenThreadsRenovado = true;
  }
  for (const r of REDES) {
    const faltam = r.precisa.filter((k) => !envEfetivo[k]);
    if (faltam.length) {
      resumo.redes[r.rede] = 'pulada';
      log(`${r.rede}: pulada, faltam os Secrets ${faltam.join(', ')}`);
      continue;
    }
    try {
      const dados = await r.coletar(envEfetivo, fetchFn, dia);
      await gravar({ ...base, rede: r.rede, dados });
      resumo.redes[r.rede] = 'ok';
      log(`${r.rede}: ok, ${dados.posts.length} post(s), seguidores ${dados.seguidores ?? '—'}` +
        (dados.raw.avisos.length ? `, ${dados.raw.avisos.length} aviso(s)` : ''));
    } catch (e) {
      const msg = semSegredos(e.message, segredos);
      resumo.redes[r.rede] = 'falhou';
      log(`${r.rede}: falhou, ${msg}`);
      try {
        await gravar({ ...base, rede: r.rede, dados: { erro: msg } });
      } catch (e2) {
        log(`${r.rede}: não consegui gravar o aviso de falha, ${semSegredos(e2.message, segredos)}`);
      }
    }
  }
  if (env.META_PAGE_TOKEN) {
    if (env.META_APP_ID && env.META_APP_SECRET) {
      resumo.diasTokenPagina = await diasDoTokenPagina({ fetchFn, token: env.META_PAGE_TOKEN, appToken: `${env.META_APP_ID}|${env.META_APP_SECRET}`, agora });
      if (resumo.diasTokenPagina !== null && resumo.diasTokenPagina <= 7) {
        resumo.avisos.push(`O token da Página para de funcionar em ${resumo.diasTokenPagina} dia(s). Gere um novo e troque o Secret META_PAGE_TOKEN (passo a passo em docs/coletor-meta.md).`);
      }
    } else {
      log('token da Página: sem META_APP_ID e META_APP_SECRET, não dá para conferir a validade');
    }
  }
  if (prepThreads) {
    resumo.diasTokenThreads = prepThreads.dias;
    if (prepThreads.dias !== null && prepThreads.dias <= 7) {
      resumo.avisos.push(`O token do Threads vence em ${prepThreads.dias} dia(s) e a renovação automática não resolveu. Gere um token novo e troque o Secret THREADS_TOKEN (passo a passo em docs/coletor-meta.md).`);
    }
  }
  for (const a of resumo.avisos) log('::warning::' + a);
  return resumo;
}

// Execução direta: node coletor/meta.mjs
if (import.meta.url === `file://${process.argv[1]}`) {
  rodar({ env: process.env })
    .then((r) => {
      const falhas = Object.values(r.redes).filter((x) => x === 'falhou').length;
      // Falha (e o GitHub manda e-mail) quando uma rede falhou ou o token do Threads está para vencer.
      if (falhas || r.avisos.length) process.exitCode = 1;
    })
    .catch((e) => {
      console.error(e.message);
      process.exitCode = 1;
    });
}
