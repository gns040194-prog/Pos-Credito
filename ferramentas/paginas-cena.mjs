// Monta as páginas "<Filme> tem cena pós-créditos?" (public/cena/), a lista da página cena-pos-creditos e o sitemap,
// a partir de ferramentas/cenas.json. Sem spoiler: só quantas cenas e em que momento dos créditos.
// O campo "resposta" é opcional: troca a frase de destaque quando a pronta não serve (ex.: Minions & Monstros).
// Filme novo: acrescente no cenas.json (com duas fontes de preferência) e em CONFIRMED (src/scenes.js), rode e confira:
//   node ferramentas/paginas-cena.mjs          escreve os arquivos
//   node ferramentas/paginas-cena.mjs --check  só confere se estão em dia (roda nos testes)
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'

const SITE = 'https://poscredito.sublu.com.br/'
const check = process.argv.includes('--check')
const filmes = JSON.parse(readFileSync('ferramentas/cenas.json', 'utf8'))
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const qtd = (n) => (n === 0 ? 'não tem cena' : `tem ${n} cena${n > 1 ? 's' : ''}`)
const resposta = (n) => (n === 0 ? 'Não. Pode sair quando os créditos começarem.' : `Sim, tem ${n} cena${n > 1 ? 's' : ''}.`)
const dia = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

function pagina(f, i) {
  const url = `${SITE}cena/${f.slug}`
  const titulo = `${f.titulo} tem cena pós-créditos?`
  const desc = `${f.cenas ? `Sim: ${f.titulo} (${f.ano}) ${qtd(f.cenas)} pós-créditos. Veja em que momento, sem spoiler.` : `Não: ${f.titulo} (${f.ano}) não tem cena pós-créditos. Resposta rápida e sem spoiler.`}`
  const outros = [1, 2, 3, 4].map((k) => filmes[(i + k) % filmes.length])
  const ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: titulo, description: desc, url, inLanguage: 'pt-BR', dateModified: f.conferido,
    about: { '@type': 'Movie', name: f.titulo, dateCreated: String(f.ano) }, isPartOf: { '@type': 'WebSite', name: 'Pós-Crédito', url: SITE } }).replace(/</g, '\\u003c')
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(titulo)} | Pós-Crédito</title>
<meta name="description" content="${esc(desc)}" />
<link rel="canonical" href="${url}" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
<link rel="stylesheet" href="/paginas.css" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="Pós-Crédito" />
<meta property="og:locale" content="pt_BR" />
<meta property="og:url" content="${url}" />
<meta property="og:title" content="${esc(titulo)}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:image" content="${SITE}og.png" />
<meta name="twitter:card" content="summary_large_image" />
<script type="application/ld+json">${ld}</script>
</head>
<body>
<div class="wrap">
<header><a href="/"><img src="/simbolo.svg" alt="" width="32" height="32" />Pós-Crédito</a></header>
<main>
<h1>${esc(titulo)}</h1>
<p class="resposta">${esc(f.resposta || resposta(f.cenas))}</p>
<p>${esc(f.quando)}</p>${f.nota ? `\n<div class="aviso"><p>${esc(f.nota)}</p></div>` : ''}
<p><a class="botao" href="/?de=busca#/t/movie/${f.tmdb}">Ver o filme no Pós-Crédito</a><br><span class="selo">100% gratuito, estamos em fase de testes</span></p>
<p>No app você vê onde assistir no Brasil, marca como Já vi e guarda o próximo da lista. Não precisa criar conta.</p>
<h2>De onde veio a resposta</h2>
<p>Conferimos em ${dia(f.conferido)}. ${f.fontes.length > 1 ? 'As fontes podem' : 'A fonte pode'} contar o que acontece na história: ${f.fontes.map(([n, u]) => `<a href="${esc(u)}" rel="noopener">${esc(n)}</a>`).join(' e ')}.</p>
<p>Viu algo diferente no cinema? Escreva para <a href="mailto:contato@sublu.com.br">contato@sublu.com.br</a>.</p>
<h2>Outros filmes</h2>
<ul>
${outros.map((o) => `<li><a href="/cena/${o.slug}">${esc(o.titulo)}</a>: ${qtd(o.cenas)}.</li>`).join('\n')}
</ul>
<p><a href="/cena-pos-creditos">Ver todos os filmes conferidos</a></p>
</main>
<footer>
<p><a href="/organizar-series">Organizar séries e filmes</a> · <a href="/alternativa-tv-time">Alternativa ao TV Time</a></p>
<p>Pós-Crédito é um app <a href="https://sublu.com.br">Sublu</a>, sem ligação com os estúdios. Usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.</p>
</footer>
</div>
</body>
</html>
`
}

const saida = new Map(filmes.map((f, i) => [`public/cena/${f.slug}.html`, pagina(f, i)]))
const item = (f) => `<li><a href="/cena/${f.slug}">${esc(f.titulo)}</a>${f.cenas ? `: ${f.cenas} cena${f.cenas > 1 ? 's' : ''}` : ''}</li>`
const lista = `<!-- filmes:inicio (montado por ferramentas/paginas-cena.mjs) -->
<h3>Tem cena</h3>
<ul>
${filmes.filter((f) => f.cenas).map(item).join('\n')}
</ul>
<h3>Não tem cena</h3>
<ul>
${filmes.filter((f) => !f.cenas).map(item).join('\n')}
</ul>
<!-- filmes:fim -->`
const central = readFileSync('public/cena-pos-creditos.html', 'utf8')
if (!/<!-- filmes:inicio[\s\S]*<!-- filmes:fim -->/.test(central)) throw new Error('Faltam as marcas filmes:inicio e filmes:fim em public/cena-pos-creditos.html')
saida.set('public/cena-pos-creditos.html', central.replace(/<!-- filmes:inicio[\s\S]*<!-- filmes:fim -->/, () => lista))
const urls = ['', 'organizar-series', 'alternativa-tv-time', 'cena-pos-creditos', ...filmes.map((f) => `cena/${f.slug}`)]
saida.set('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE}${u}</loc></url>\n`).join('')}</urlset>\n`)

mkdirSync('public/cena', { recursive: true })
const ler = (a) => { try { return readFileSync(a, 'utf8') } catch { return null } }
const velhos = [...saida].filter(([a, t]) => ler(a) !== t).map(([a]) => a)
const sobrando = readdirSync('public/cena').map((a) => `public/cena/${a}`).filter((a) => !saida.has(a))
if (check) {
  if (velhos.length || sobrando.length) { console.error(`Rode node ferramentas/paginas-cena.mjs. Fora do dia: ${[...velhos, ...sobrando].join(', ')}`); process.exit(1) }
  console.log(`OK: ${filmes.length} filmes`)
} else {
  for (const a of velhos) writeFileSync(a, saida.get(a))
  console.log(`${velhos.length} arquivos escritos, ${filmes.length} filmes${sobrando.length ? `. Apague: ${sobrando.join(', ')}` : ''}`)
}
