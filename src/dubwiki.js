// Leitura da Dublagem Wiki (dublagem.fandom.com) — conteúdo CC BY-SA, com crédito na tela.
// Funções puras (sem rede) para poder testar com páginas salvas.

/** Remove marcação de wiki e devolve texto simples */
export function clean(s = '') {
  let t = s
  t = t.replace(/<ref[^>]*\/>/gi, '').replace(/<ref[\s\S]*?<\/ref>/gi, '')
  t = t.replace(/\[\[(?:Arquivo|File|Imagem|Image):[^\]]*\]\]/gi, '')
  for (let i = 0; i < 3; i++) t = t.replace(/\{\{(?:Pequena|small)\|([^{}]*)\}\}/gi, '($1)').replace(/\{\{[^{}]*\}\}/g, '')
  t = t.replace(/<br\s*\/?>/gi, ' / ').replace(/<\/?(small|span|b|i|center|sup|sub|u|s)[^>]*>/gi, '')
  t = t.replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g, '$2').replace(/\[\[([^\]]*)\]\]/g, '$1')
  t = t.replace(/'{2,}/g, '').replace(/\s+/g, ' ').replace(/(\s*\/\s*){2,}/g, ' / ').replace(/\s*\/\s*\(/g, ' (')
  t = t.replace(/,\s*\/\s*/g, ', ').replace(/(\s*\/\s*)+$/g, '').replace(/^(\s*\/\s*)+/, '')
  return t.trim()
}

/** Links internos de uma célula: [{ page, name }] */
export function links(s = '') {
  const out = []
  for (const m of s.matchAll(/\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g)) {
    if (/^(Arquivo|File|Imagem|Image|Categoria|Category):/i.test(m[1])) continue
    out.push({ page: m[1].trim(), name: clean(m[2] || m[1]) })
  }
  return out
}

// separa "atributos | conteúdo" sem confundir com o | de [[link|texto]]
function splitAttrs(cell) {
  let depth = 0
  for (let i = 0; i < cell.length; i++) {
    const two = cell.slice(i, i + 2)
    if (two === '[[' || two === '{{') { depth++; i++; continue }
    if (two === ']]' || two === '}}') { depth--; i++; continue }
    if (cell[i] === '|' && depth === 0) {
      const attrs = cell.slice(0, i)
      if (/=/.test(attrs) && !/\[\[/.test(attrs)) return [attrs, cell.slice(i + 1)]
      return ['', cell]
    }
  }
  return ['', cell]
}
const num = (attrs, k) => Number((attrs.match(new RegExp(`${k}\\s*=\\s*"?(\\d+)`, 'i')) || [])[1] || 1)

/** Lê uma wikitable em grade (respeitando rowspan/colspan) */
export function parseTable(src) {
  const rows = []
  let cur = null
  for (const raw of src.split('\n')) {
    const line = raw.trim()
    if (line.startsWith('{|') || line.startsWith('|}') || line.startsWith('|+')) continue
    if (line.startsWith('|-')) { cur = null; continue }
    if (line.startsWith('!') || line.startsWith('|')) {
      if (!cur) { cur = []; rows.push(cur) }
      const head = line[0] === '!'
      const parts = line.slice(1).split(head ? /!!|\|\|/ : /\|\|/)
      for (const p of parts) {
        const [attrs, content] = splitAttrs(p)
        cur.push({ head, content, rs: num(attrs, 'rowspan'), cs: num(attrs, 'colspan') })
      }
    } else if (cur && cur.length) {
      cur[cur.length - 1].content += '\n' + raw // conteúdo em várias linhas
    }
  }
  const grid = []
  const carry = [] // carry[col] = { cell, left }
  for (const r of rows) {
    const out = []
    let col = 0
    const take = () => { while (carry[col]?.left > 0) { out[col] = carry[col].cell; carry[col].left--; col++ } }
    for (const c of r) {
      take()
      for (let k = 0; k < c.cs; k++) {
        out[col] = c
        if (c.rs > 1) carry[col] = { cell: c, left: c.rs - 1 }
        col++
      }
    }
    take()
    while (col < carry.length) { if (carry[col]?.left > 0) { out[col] = carry[col].cell; carry[col].left-- } col++ }
    grid.push({ cells: out, raw: r })
  }
  return grid
}

/** Elenco de dublagem: [{ character, original, dubbers: [{page,name}] }] */
export function parseCast(wikitext) {
  const tables = wikitext.match(/\{\|[\s\S]*?\n\|\}/g) || []
  for (const t of tables) {
    const grid = parseTable(t)
    const hi = grid.findIndex((g) => g.raw.every((c) => c.head) && g.raw.some((c) => /dublad/i.test(clean(c.content))))
    if (hi < 0) continue
    const heads = grid[hi].cells.map((c) => clean(c?.content || '').toLowerCase())
    const iChar = heads.findIndex((h) => /personag/.test(h))
    const iDub = heads.findIndex((h) => /dublad/.test(h) && !/original/.test(h))
    let iOrig = heads.findIndex((h) => /original|intérpret|interpret|seiy|vozes|ator|atriz|elenco/.test(h) && !/dublad/.test(h))
    if (iChar < 0 || iDub < 0) continue
    const out = []
    const seen = new Set()
    for (const g of grid.slice(hi + 1)) {
      if (g.raw.length && g.raw.every((c) => c.head)) continue // títulos de grupo
      const ch = g.cells[iChar], db = g.cells[iDub], og = iOrig >= 0 ? g.cells[iOrig] : null
      if (!ch || !db) continue
      const dubbers = links(db.content).filter((l) => l.name && !/^n\/?a$/i.test(l.name))
      const character = clean(ch.content), original = og ? clean(og.content) : ''
      if (!character || !dubbers.length) continue
      const key = character + '|' + original + '|' + dubbers.map((d) => d.page).join(',')
      if (seen.has(key)) continue
      seen.add(key)
      out.push({ character, original, dubbers })
    }
    if (out.length) return out
  }
  return []
}

/** Dados do quadro (infobox) */
export function infobox(wikitext) {
  const get = (k) => { const m = wikitext.match(new RegExp(`\\|\\s*${k}\\s*=([^\\n]*)`)); return m ? m[1].trim() : '' }
  return { ano: (clean(get('ano')).match(/\d{4}/) || [''])[0], original: clean(get('título_original')), imagem: get('imagem') || get('image1'), nome: clean(get('nome')), nascimento: clean(get('nascimento')) }
}

const SKIP = /game|jogo|outras|comercia|propaganda|publicidade|locu|narra[cç][aã]o de|youtube|podcast|internet/i
/** Trabalhos de um dublador: [{ actor, items: [{ title, page, year, character, kind }] }] */
export function parseWorks(wikitext) {
  const start = wikitext.search(/^==\s*'*\s*Trabalhos em Dublagem/im)
  if (start < 0) return []
  const rest = wikitext.slice(start + 5)
  const end = rest.search(/^==[^=]/m)
  const body = end >= 0 ? rest.slice(0, end) : rest
  const groups = []
  let g = null, kind = ''
  for (const raw of body.split('\n')) {
    const line = raw.trim()
    const h = line.match(/^(={3,6})\s*(.*?)\s*\1$/)
    if (h) {
      const level = h[1].length, text = clean(h[2])
      if (level === 3) {
        const cat = /^(filmes|séries|series|anima|animes|novelas|reality|desenhos|minissérie|documentári|especiais|programas|curtas|telefilmes)/i.test(text)
        g = { actor: cat ? '' : text, label: text, items: [] }; groups.push(g); kind = cat ? text : ''
      } else kind = text
      continue
    }
    if (!line.startsWith('*') || SKIP.test(kind)) continue
    const lk = line.match(/\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/)
    if (!lk) continue
    const after = line.slice(line.indexOf(lk[0]) + lk[0].length)
    const year = (after.match(/\((\d{4})/) || [])[1] || ''
    const character = clean(after.split(/\)\s*-\s*/)[1] || after.split(/\s-\s/)[1] || '').replace(/\s*\([^)]*\)\s*$/, '').trim()
    if (/^ele mesm|^ela mesm|^si mesm|^narrador$/i.test(character)) continue
    if (!g) { g = { actor: '', label: 'Trabalhos', items: [] }; groups.push(g) }
    g.items.push({ title: clean(lk[2] || lk[1]), page: lk[1], year, character, kind })
  }
  return groups.filter((x) => x.items.length)
}
