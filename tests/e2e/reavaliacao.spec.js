// Passos baratos da reavaliação de 14/12/2026 (relatório do site): só qualidade e velocidade, sem funcionalidade nova.
import { readFileSync } from 'node:fs'
import { test, expect } from '@playwright/test'
import { mockApp } from './helpers'

const movie = (id, title, extra = {}) => ({ id, title, media_type: 'movie', release_date: '2010-07-16', runtime: 120, poster_path: `/p${id}.svg`, genres: [], overview: 'Sinopse.',
  credits: { cast: [], crew: [] }, release_dates: { results: [] }, videos: { results: [] }, keywords: { keywords: [] }, ...extra })
const ALTA = Array.from({ length: 6 }, (_, i) => movie(10 + i, `Em Alta ${i + 1}`))
const tmdb = (p) => {
  if (p === '/trending/all/week') return { page: 1, total_pages: 1, results: ALTA }
  if (p === '/movie/10') return ALTA[0]
  return undefined
}

// Escala de letra combinada (R11 completo): 10 só nas etiquetas sobre a capa
const SCALE = [10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 28, 34, 40, 52]
const COVER_LABELS = /ribbon|cinebadge|pcpill/

test('Passo 1: o navegador é avisado cedo que capas e dados vêm do TMDB', async ({ page }) => {
  await mockApp(page, { tmdb })
  await page.goto('/')
  await expect(page.locator('link[rel="preconnect"][href="https://image.tmdb.org"]')).toHaveCount(1)
  // capa é imagem comum (sem crossorigin); os dados são buscados pelo código (com crossorigin)
  await expect(page.locator('link[rel="preconnect"][href="https://image.tmdb.org"]')).not.toHaveAttribute('crossorigin', /.*/)
  await expect(page.locator('link[rel="preconnect"][href="https://api.themoviedb.org"]')).toHaveAttribute('crossorigin', /.*/)
})

test('Passo 2: no celular a capa da fileira é a de 185 px; no computador continua escolhendo pela tela', async ({ page }) => {
  await mockApp(page, { tmdb })
  await page.goto('/')
  const first = page.locator('section.row').first().locator('img.poster').first()
  await expect(first).toBeVisible()
  // celular de tela densa (Pixel 7, 2,6x) pegava a de 342 px antes
  await expect.poll(() => first.evaluate((e) => e.currentSrc)).toContain('/w185/')
  // a capa continua com o mesmo tamanho na tela
  expect(Math.round((await first.boundingBox()).width)).toBe(112)
  // no computador, a capa de 168 px em tela densa pede a de 342 px (nítida)
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.reload()
  const big = page.locator('section.row').first().locator('img.poster').first()
  await expect(big).toBeVisible()
  await expect.poll(() => big.evaluate((e) => e.currentSrc)).toContain('/w342/')
  // a página do filme não muda (capa grande, sem versão de celular)
  await page.setViewportSize({ width: 412, height: 839 })
  await page.goto('/#/t/movie/10')
  await expect(page.locator('.dhead img.poster')).toBeVisible()
  await expect(page.locator('.dhead picture')).toHaveCount(0)
})

test('Passo 3: o CSS só usa os tamanhos de letra da escala', async () => {
  const css = readFileSync(new URL('../../src/index.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const off = []
  for (const block of css.split('}')) {
    const sel = block.split('{').slice(-2, -1)[0]?.trim() || ''
    for (const m of block.matchAll(/font-size:\s*(\d+)px/g)) {
      const px = Number(m[1])
      if (!SCALE.includes(px)) off.push(`${sel}: ${px}px`)
      else if (px === 10 && !COVER_LABELS.test(block)) off.push(`${sel}: 10px fora das etiquetas da capa`)
    }
  }
  expect(off).toEqual([])
})

test('Passo 3: Início e página do filme na tela só com letras da escala', async ({ page }) => {
  await mockApp(page, { tmdb })
  const sizesOnScreen = () => page.evaluate(() => {
    const seen = new Set()
    for (const el of document.querySelectorAll('body *')) {
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
      if (!own || !el.getClientRects().length) continue
      seen.add(parseFloat(getComputedStyle(el).fontSize))
    }
    return [...seen].sort((a, b) => a - b)
  })
  await page.goto('/')
  await expect(page.locator('section.row').first().locator('.cardtitle').first()).toBeVisible()
  for (const px of await sizesOnScreen()) expect(SCALE, `Início: ${px}px`).toContain(px)
  await page.goto('/#/t/movie/10')
  await expect(page.locator('.dhead h1')).toBeVisible()
  for (const px of await sizesOnScreen()) expect(SCALE, `Filme: ${px}px`).toContain(px)
})
