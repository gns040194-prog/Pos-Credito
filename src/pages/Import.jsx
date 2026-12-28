import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { readFiles, entriesIMDb, entriesLetterboxd, entriesNetflix, entriesTVTime, matchAll } from '../importers'
import { importTitles, setEpisodes } from '../store'
import { titleOf, img, isAnime } from '../tmdb'
import { Icon, BACK, bar } from '../components/ui'
import { Icone } from '../components/Icone'

const SOURCES = {
  imdb: {
    name: 'IMDb', cor: '#f5c518', accept: '.csv',
    how: ['No site do IMDb (pelo navegador), entre na sua conta.', 'Abra "Suas avaliações" (Your Ratings), toque em ⋮ e em "Exportar".', 'Para a lista de desejos, abra a Watchlist e exporte também.', 'Escolha aqui os arquivos .csv baixados (pode escolher os dois).'],
    parse: entriesIMDb,
  },
  letterboxd: {
    name: 'Letterboxd', cor: '#00c030', accept: '.zip,.csv',
    how: ['No site do Letterboxd, vá em Configurações → Importar e exportar.', 'Toque em "Exportar seus dados" e baixe o arquivo .zip.', 'Escolha aqui o .zip inteiro (não precisa abrir).'],
    parse: entriesLetterboxd,
  },
  netflix: {
    name: 'Netflix', cor: '#e50914', accept: '.csv',
    how: ['No navegador, entre em netflix.com → Conta → Perfis → escolha o perfil.', 'Abra "Atividade de visualização" e toque em "Baixar tudo" no fim da página.', 'Escolha aqui o arquivo .csv baixado.', 'Filmes viram "Já vi"; nas séries, o app tenta marcar os episódios pelo nome.'],
    parse: entriesNetflix,
  },
  tvtime: {
    name: 'TV Time', cor: '#7c4dff', accept: '.zip,.csv',
    how: ['O TV Time encerrou em 15/07/2026. Se você baixou seus dados antes (arquivo gdpr-data.zip), escolha ele aqui — não precisa abrir.', 'Também aceitamos os arquivos .csv soltos de dentro do zip.', 'Séries, episódios marcados, filmes, notas e favoritos vêm junto. Nada do que você já marcou aqui é rebaixado.'],
    parse: entriesTVTime,
  },
}

export default function Import() {
  const nav = useNavigate()
  const [src, setSrc] = useState(null)
  const [st, setSt] = useState({ phase: 'pick' }) // pick | reading | matching | review | done | error
  const [skip, setSkip] = useState(() => new Set())
  const S = SOURCES[src]

  async function onFiles(e) {
    const files = [...e.target.files]
    if (!files.length) return
    setSt({ phase: 'reading' })
    try {
      const entries = S.parse(await readFiles(files))
      if (!entries.length) return setSt({ phase: 'error', msg: `Não encontrei dados do ${S.name} nesse arquivo. Confira se é o arquivo certo.` })
      setSt({ phase: 'matching', done: 0, total: entries.length })
      const res = await matchAll(entries, (done, total) => setSt({ phase: 'matching', done, total }))
      setSkip(new Set())
      setSt({ phase: 'review', ...res })
    } catch {
      setSt({ phase: 'error', msg: 'Não consegui ler o arquivo. Verifique a internet e se o arquivo é o certo.' })
    }
  }

  function doImport() {
    const chosen = st.found.filter((f) => !skip.has(f.key))
    const n = importTitles(chosen.map((f) => ({
      info: { media_type: f.it.media_type, tmdb_id: f.it.id, title: titleOf(f.it), poster_path: f.it.poster_path, genre_ids: f.it.genre_ids || (f.it.genres || []).map((g) => g.id), anime: isAnime(f.it) },
      status: f.status, rating: f.rating, date: f.date, favorite: f.favorite,
    })))
    let eps = 0
    for (const f of chosen) if (f.episodes?.length) {
      setEpisodes({ media_type: 'tv', tmdb_id: f.it.id, title: titleOf(f.it), poster_path: f.it.poster_path }, f.episodes, true, { share: false })
      eps += f.episodes.length
    }
    setSt({ phase: 'done', n, eps })
  }

  const label = { assistido: 'Já vi', assistindo: 'Assistindo', quero: 'Quero assistir', abandonei: 'Abandonei' }
  const resumo = st.phase === 'review' ? (() => {
    const chosen = st.found.filter((f) => !skip.has(f.key))
    const series = chosen.filter((f) => f.it.media_type === 'tv').length
    const filmes = chosen.filter((f) => f.it.media_type === 'movie').length
    const eps = chosen.reduce((a, f) => a + (f.episodes?.length || 0), 0)
    return [series && `${series} série(s)`, eps && `${eps} episódio(s)`, filmes && `${filmes} filme(s)`].filter(Boolean).join(' · ')
  })() : ''
  return (
    <div className="page">
      <header className="top">
        <div className="row-h">
          <button className="back static" onClick={() => (src && st.phase !== 'done' ? (setSrc(null), setSt({ phase: 'pick' })) : nav(-1))} aria-label="Voltar"><Icon d={BACK} /></button>
          <h1 className="h-sm grow">{S ? `Importar do ${S.name}` : 'Importar de outro app'}</h1>
        </div>
      </header>

      {!src && (
        <>
          <p className="muted sm">Traga o que você já registrou em outro app. Nada do que você já marcou aqui é rebaixado.</p>
          <div className="cats">
            {Object.entries(SOURCES).map(([k, s]) => (
              <button key={k} className="cat" onClick={() => setSrc(k)}><span className="catemoji catcor" aria-hidden="true" style={{ background: s.cor }} />{s.name}</button>
            ))}
          </div>
        </>
      )}

      {S && st.phase === 'pick' && (
        <section className="box">
          <h2>Como baixar o arquivo</h2>
          <ol className="howto">{S.how.map((h, i) => <li key={i} className="sm">{h}</li>)}</ol>
          <label className="btn primary wide filebtn">
            Escolher arquivo
            <input type="file" accept={S.accept} multiple onChange={onFiles} hidden />
          </label>
        </section>
      )}

      {(st.phase === 'reading' || st.phase === 'matching') && (
        <section className="box center-t">
          <p className="sm">{st.phase === 'reading' ? 'Lendo o arquivo…' : `Reconhecendo títulos… ${st.done} de ${st.total}`}</p>
          {st.phase === 'matching' && <div className="pbar"><div style={bar(st.done / st.total)} /></div>}
          <p className="muted xs">Pode levar alguns minutos em listas grandes. Mantenha esta tela aberta.</p>
        </section>
      )}

      {st.phase === 'error' && (
        <section className="box">
          <p className="err">{st.msg}</p>
          <button className="btn" onClick={() => setSt({ phase: 'pick' })}>Tentar de novo</button>
        </section>
      )}

      {st.phase === 'review' && (
        <>
          <p className="sm"><b>{st.found.length - skip.size}</b> título(s) para importar{st.missing.length ? <> · <span className="muted">{st.missing.length} não reconhecido(s)</span></> : null}</p>
          {resumo && <p className="muted xs">{resumo}</p>}
          <p className="muted xs">Toque num título para tirar da importação.</p>
          <div className="grid impgrid">
            {st.found.map((f) => {
              const off = skip.has(f.key)
              return (
                <button key={f.key} className={`impcard ${off ? 'off' : ''}`} onClick={() => { const n = new Set(skip); off ? n.delete(f.key) : n.add(f.key); setSkip(n) }}>
                  {f.it.poster_path ? <img src={img(f.it.poster_path, 'w185')} alt="" loading="lazy" /> : <span className="ph">{titleOf(f.it)}</span>}
                  <span className="cardtitle">{titleOf(f.it)}</span>
                  <span className="xs muted">{off ? 'Não importar' : `${label[f.status]}${f.rating ? ` · ★ ${f.rating}` : ''}${f.episodes?.length ? ` · ${f.episodes.length} ep.` : ''}`}</span>
                </button>
              )
            })}
          </div>
          {st.missing.length > 0 && (
            <details className="box missing">
              <summary className="sm">Não reconhecidos ({st.missing.length})</summary>
              <ul>{st.missing.slice(0, 200).map((m, i) => <li key={i} className="xs muted">{m}</li>)}</ul>
              <p className="xs muted">Você pode buscar esses títulos manualmente na Busca.</p>
            </details>
          )}
          <button className="btn primary wide impbtn" disabled={st.found.length === skip.size} onClick={doImport}>Importar {st.found.length - skip.size} título(s)</button>
        </>
      )}

      {st.phase === 'done' && (
        <section className="box center-t">
          <div className="obicon" style={{ margin: '8px auto' }}><Icone nome="temporada" size={44} /></div>
          <h2>Importação concluída</h2>
          <p className="sm">{st.n} título(s){st.eps ? ` e ${st.eps} episódio(s)` : ''} adicionados à sua lista.</p>
          <button className="btn primary" onClick={() => nav('/lista')}>Ver minha lista</button>
        </section>
      )}
    </div>
  )
}
