// Gera a imagem da retrospectiva (formato story 1080×1920) e abre o compartilhar do celular
import { img } from './tmdb'
import { SUPABASE_URL } from './config'
import { fmtHours } from './stats'
import { fmtRating } from './components/ui'

const loadOne = (src) => new Promise((res) => {
  if (!src) return res(null)
  const i = new Image()
  i.crossOrigin = 'anonymous'
  const t = setTimeout(() => res(null), 7000)
  i.onload = () => { clearTimeout(t); res(i) }
  i.onerror = () => { clearTimeout(t); res(null) }
  i.src = src
})
/** O TMDB não libera os pôsteres para o canvas: tenta direto, depois por um repassador com permissão */
async function load(src) {
  if (!src || !src.includes('image.tmdb.org')) return loadOne(src)
  const path = new URL(src).pathname
  for (const u of [src, `https://wsrv.nl/?url=image.tmdb.org${path}`, `${SUPABASE_URL}/functions/v1/cinemas?acao=img&p=${encodeURIComponent(path)}`]) {
    const i = await loadOne(u)
    if (i) return i
  }
  return null
}

function fit(ctx, text, max) {
  if (ctx.measureText(text).width <= max) return text
  while (text.length > 1 && ctx.measureText(text + '…').width > max) text = text.slice(0, -1)
  return text + '…'
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath()
}

export async function drawRetro(year, S) {
  const W = 1080, H = 1920
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const ctx = c.getContext('2d')
  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#1b1d26'); bg.addColorStop(0.55, '#0b0c10'); bg.addColorStop(1, '#2a1214')
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H)
  const glow = ctx.createRadialGradient(W * 0.85, 160, 0, W * 0.85, 160, 600)
  glow.addColorStop(0, 'rgba(229,72,77,.35)'); glow.addColorStop(1, 'rgba(229,72,77,0)')
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H)

  const F = (w, s) => `${w} ${s}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`
  const grad = ctx.createLinearGradient(80, 0, 900, 0); grad.addColorStop(0, '#ff6b5b'); grad.addColorStop(1, '#f5c451')
  const logo = await load('./simbolo.svg')
  if (logo) ctx.drawImage(logo, 80, 110, 84, 84)
  ctx.fillStyle = '#f2f3f5'; ctx.font = F(700, 40); ctx.fillText('Pós-Crédito', 186, 166)
  ctx.fillStyle = '#9aa1ad'; ctx.font = F(600, 38); ctx.fillText('RETROSPECTIVA', 80, 320)
  ctx.fillStyle = grad; ctx.font = F(800, 210); ctx.fillText(String(year), 70, 510)

  ctx.fillStyle = '#9aa1ad'; ctx.font = F(500, 40); ctx.fillText('Tempo assistindo', 80, 640)
  ctx.fillStyle = '#f2f3f5'; ctx.font = F(800, 96); ctx.fillText(fmtHours(S.minutes), 80, 740)

  const nums = [[S.movies, S.movies === 1 ? 'filme' : 'filmes'], [S.eps, S.eps === 1 ? 'episódio' : 'episódios'], [S.shows, S.shows === 1 ? 'série' : 'séries']].filter((x) => x[0])
  nums.forEach(([n, l], i) => {
    const x = 80 + i * 320
    ctx.fillStyle = '#f2f3f5'; ctx.font = F(800, 72); ctx.fillText(n.toLocaleString('pt-BR'), x, 880)
    ctx.fillStyle = '#9aa1ad'; ctx.font = F(500, 36); ctx.fillText(l, x, 930)
  })

  // Pôsteres: série do ano + melhores notas
  const picks = []
  if (S.topShow?.eps.length) picks.push({ t: S.topShow.t, label: 'Série do ano' })
  for (const b of S.best) if (picks.length < 3 && !picks.some((p) => p.t.key === b.t.key)) picks.push({ t: b.t, label: `★ ${fmtRating(b.t.rating)}` })
  const imgs = await Promise.all(picks.map((p) => load(img(p.t.poster_path, 'w342'))))
  const pw = 280, ph = 420, gap = (W - 160 - pw * 3) / 2
  picks.forEach((p, i) => {
    const x = 80 + i * (pw + gap), y = 1010
    ctx.save(); roundRect(ctx, x, y, pw, ph, 22); ctx.clip()
    ctx.fillStyle = '#1e2128'; ctx.fillRect(x, y, pw, ph)
    if (imgs[i]) ctx.drawImage(imgs[i], x, y, pw, ph)
    else { ctx.fillStyle = '#9aa1ad'; ctx.font = F(600, 30); ctx.fillText(fit(ctx, p.t.title, pw - 30), x + 15, y + ph / 2) }
    ctx.restore()
    ctx.fillStyle = i === 0 && S.topShow?.eps.length ? '#f5c451' : '#f2f3f5'; ctx.font = F(700, 32); ctx.fillText(fit(ctx, p.label, pw), x, y + ph + 50)
  })

  let y = picks.length ? 1560 : 1100
  const lines = [['Gênero do ano', S.genres[0]?.name], ['Rosto do ano', S.people[0]?.name], ['Voz do ano', S.voice?.name], ['Melhor companhia', S.mates[0]?.name]].filter((l) => l[1])
  ctx.font = F(500, 38)
  const vx = 80 + Math.max(0, ...lines.map((l) => ctx.measureText(l[0]).width)) + 32
  for (const [k, v] of lines) {
    ctx.fillStyle = '#9aa1ad'; ctx.font = F(500, 38); ctx.fillText(k, 80, y)
    ctx.fillStyle = '#f2f3f5'; ctx.font = F(700, 44); ctx.fillText(fit(ctx, v, W - 80 - vx), vx, y)
    y += 72
  }

  ctx.fillStyle = '#5d6370'; ctx.font = F(500, 30); ctx.fillText('Feito no app Pós-Crédito', 80, H - 90)
  return new Promise((res) => c.toBlob(res, 'image/png'))
}

export async function shareRetro(year, S) {
  const blob = await drawRetro(year, S)
  if (!blob) return
  const file = new File([blob], `retrospectiva-${year}.png`, { type: 'image/png' })
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: `Minha retrospectiva ${year}` }); return }
  } catch (e) { if (e?.name === 'AbortError') return }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = file.name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
