// Retrospectiva: cartões principais e "A voz do seu ano" (Dublagem Wiki simulada)
import { test, expect } from '@playwright/test'
import { mockApp, login, title } from './helpers'

const Y = new Date(Date.now() - 3 * 3600e3).getFullYear()
const T = { 1: ['Dragon Ball Super: Super Hero', 'Goku'], 2: ['Bob Esponja: O Resgate', 'Bob Esponja'], 3: ['Toy Story 4', 'Woody'] }
const page_ = (t, ch, dub) => `{{Infobox Filme\n| ano = 2022\n}}\n{| class="wikitable"\n! Personagem !! Original !! Dublador\n|-\n| ${ch} || X || [[${dub}]]\n|}`

test('retrospectiva mostra a voz do ano quando a mesma voz aparece em 2 títulos', async ({ page }) => {
  const { errors } = await mockApp(page, {
    rows: [1, 2, 3].map((id) => title('movie', id, T[id][0], 'assistido', { runtime: 100, watched_at: `${Y}-0${id + 2}-10T10:00:00Z` })),
    tmdb: (p) => { const m = p.match(/^\/movie\/(\d)$/); if (m) return { id: +m[1], title: T[m[1]][0], original_title: T[m[1]][0], release_date: '2022-01-01', genres: [{ id: 16 }], production_countries: [{ iso_3166_1: 'US' }], credits: { cast: [] } } },
    wiki: (u) => {
      if (u.searchParams.get('prop') === 'pageimages') return { query: { pages: [] } }
      const titles = (u.searchParams.get('titles') || '').split('|')
      return { query: { pages: titles.map((t) => { const id = Object.keys(T).find((k) => T[k][0] === t); return id ? { title: t, revisions: [{ slots: { main: { content: page_(t, T[id][1], id === '3' ? 'Marco Ribeiro' : 'Wendel Bezerra') } } }] } : { title: t, missing: true } }) } }
    },
  })
  await login(page, `/retrospectiva/${Y}`)
  await expect(page.locator('.rc-voice')).toBeVisible({ timeout: 15_000 })
  await expect(page.locator('.rc-voice')).toContainText('Wendel Bezerra')
  await expect(page.locator('.rc-voice')).toContainText('Goku')
  await expect(page.locator('.rsum')).toContainText('Voz do ano: Wendel Bezerra')
  expect(errors).toEqual([])
})
