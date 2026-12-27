// Testes do aviso único por faixa (supabase/functions/push/resumo.js). Rode: node --test tests/avisos/resumo.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { montarResumo, faixaDe, FAIXAS, DIARIOS } from '../../supabase/functions/push/resumo.js'

const APP = 'https://poscredito.sublu.com.br/'
const ep = { id: 1, kind: 'new_episode', media_type: 'tv', tmdb_id: 10, title: 'Andor', message: 'Episódio novo hoje: T2E1' }
const estreia = { id: 2, kind: 'show_premiere', media_type: 'tv', tmdb_id: 11, title: 'Nova Série', message: 'Estreia hoje' }
const filme = { id: 3, kind: 'movie_release', media_type: 'movie', tmdb_id: 12, title: 'Duna 3', message: 'Estreou hoje nos cinemas 🍿' }
const campanha = { id: 4, kind: 'event', title: 'Semana do Cinema', message: 'Começou hoje' }

test('um aviso só: igual ao de hoje, abrindo o título', () => {
  assert.deepEqual(montarResumo([ep], APP, 'manha'), { title: 'Andor', body: 'Episódio novo hoje: T2E1', tag: 'pc-10-new_episode', url: `${APP}#/t/tv/10` })
})

test('vários avisos viram um só, com os dois primeiros e "e mais", abrindo a tela Avisos', () => {
  const r = montarResumo([ep, estreia, filme, campanha], APP, 'noite')
  assert.equal(r.title, '4 novidades para você')
  assert.equal(r.body, 'Andor: Episódio novo hoje: T2E1 · Nova Série: Estreia hoje · e mais 2')
  assert.equal(r.url, `${APP}#/avisos`)
  assert.equal(r.tag, 'pc-resumo-noite')
})

test('dois avisos: sem "e mais"', () => {
  assert.equal(montarResumo([ep, estreia], APP, 'tarde').body, 'Andor: Episódio novo hoje: T2E1 · Nova Série: Estreia hoje')
})

test('campanha sozinha abre o app', () => {
  assert.equal(montarResumo([campanha], APP, 'manha').url, APP)
})

test('sem escolha ou valor estranho vale a manhã', () => {
  assert.equal(faixaDe(undefined), 'manha')
  assert.equal(faixaDe('madrugada'), 'manha')
  assert.equal(faixaDe('noite'), 'noite')
  assert.equal(faixaDe('nenhum'), 'nenhum')
})

test('tarde e noite também pegam o que ficou para trás; "não receber" nunca entra', () => {
  assert.deepEqual(FAIXAS.manha, ['manha'])
  assert.deepEqual(FAIXAS.tarde, ['manha', 'tarde'])
  assert.deepEqual(FAIXAS.noite, ['manha', 'tarde', 'noite'])
  for (const f of Object.values(FAIXAS)) assert.ok(!f.includes('nenhum'))
})

test('estreia do dia segue a faixa, como episódio novo', () => {
  for (const k of ['new_episode', 'show_premiere', 'movie_release', 'event']) assert.ok(DIARIOS.includes(k))
  for (const k of ['joined', 'episodes', 'movie', 'rec_watched']) assert.ok(!DIARIOS.includes(k))
})

test('a lista de avisos do dia é a mesma no banco (horario-avisos.sql)', async () => {
  const { readFile } = await import('node:fs/promises')
  const sql = await readFile(new URL('../../supabase/horario-avisos.sql', import.meta.url), 'utf8')
  const lista = sql.match(/new\.kind in \(([^)]*)\)/)[1].split(',').map((s) => s.trim().replace(/'/g, ''))
  assert.deepEqual(lista, DIARIOS)
})
