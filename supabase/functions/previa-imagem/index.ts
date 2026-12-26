// Função "previa-imagem" do Pós-Crédito (Supabase Edge Function)
// Desenha a imagem da prévia do link de indicação: o fundo do filme (TMDB, 780x439) com o logo pequeno no canto.
//   GET ?id=<código da indicação>  -> image/jpeg
// Só desenha para indicações que existem (invite_preview), então não serve para gerar imagem de qualquer filme.
// Se algo falhar, manda para o fundo do TMDB sem logo (ou para a imagem padrão do app): a prévia nunca quebra.
// Publicar sem exigir login (o WhatsApp não manda login): supabase functions deploy previa-imagem --no-verify-jwt
// Quem usa: servidor/previa.js, quando a variável PREVIA_IMAGEM_URL aponta para esta função.
// Versão Deno do imagescript: a do npm escolhe o desenho para Node e quebra no Supabase ("unsupported arch/platform", 26/12/2026).
import { decode, Image } from 'https://deno.land/x/imagescript@1.3.0/mod.ts'

const APP = 'https://poscredito.sublu.com.br'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const LOGO = 68 // lado do logo em pixels, numa imagem de 780 de largura
const MARGEM = 18

let logoPronto: Promise<Image> | null = null
const logo = () =>
  (logoPronto ??= fetch(`${APP}/icon-192-v2.png`)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`logo ${r.status}`))))
    .then(async (b) => ((await decode(new Uint8Array(b))) as Image).resize(LOGO, LOGO))
    .catch((e) => { logoPronto = null; throw e }))

const prontas = new Map<string, Uint8Array>() // poucas imagens recentes, para o mesmo link não ser desenhado duas vezes
const ir = (url: string) => new Response(null, { status: 302, headers: { Location: url, 'Cache-Control': 'public, max-age=300' } })
const jpeg = (b: Uint8Array) => new Response(b as BodyInit, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=604800' } })

async function tmdbToken() {
  const env = Deno.env.get('TMDB_TOKEN')
  if (env) return env
  const r = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/app_secrets?name=eq.tmdb_token&select=value`, {
    headers: { apikey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}` },
  })
  return r.ok ? ((await r.json())[0]?.value as string | undefined) : undefined
}

Deno.serve(async (req) => {
  if (req.method !== 'GET') return new Response('só GET', { status: 405 })
  const id = (new URL(req.url).searchParams.get('id') || '').toLowerCase()
  if (!UUID.test(id)) return ir(`${APP}/og.png`)
  const pronta = prontas.get(id)
  if (pronta) return jpeg(pronta)

  let fundo = ''
  try {
    const anon = Deno.env.get('SUPABASE_ANON_KEY')!
    const r = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/rpc/invite_preview`, {
      method: 'POST',
      headers: { apikey: anon, Authorization: `Bearer ${anon}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_kind: 'indicacao', p_id: id }),
    })
    const ind = r.ok ? await r.json() : null
    if (!ind?.tmdb_id || !['movie', 'tv'].includes(ind.media_type)) return ir(`${APP}/og.png`)

    const token = await tmdbToken()
    const t = await fetch(`https://api.themoviedb.org/3/${ind.media_type}/${Number(ind.tmdb_id)}?language=pt-BR`, {
      headers: { Authorization: `Bearer ${token}`, accept: 'application/json' },
    }).then((x) => (x.ok ? x.json() : null))
    if (!t?.backdrop_path) return ir(`${APP}/og.png`)
    fundo = `https://image.tmdb.org/t/p/w780${t.backdrop_path}`

    const [bytes, marca] = await Promise.all([fetch(fundo).then((x) => (x.ok ? x.arrayBuffer() : Promise.reject(new Error(`fundo ${x.status}`)))), logo()])
    const img = (await decode(new Uint8Array(bytes))) as Image
    if (img.width !== 780) img.resize(780, Image.RESIZE_AUTO)
    img.composite(marca, img.width - LOGO - MARGEM, img.height - LOGO - MARGEM)
    const out = await img.encodeJPEG(82)
    if (prontas.size > 50) prontas.delete(prontas.keys().next().value!)
    prontas.set(id, out)
    return jpeg(out)
  } catch (e) {
    console.error('previa-imagem', id, String(e))
    return ir(fundo || `${APP}/og.png`)
  }
})
