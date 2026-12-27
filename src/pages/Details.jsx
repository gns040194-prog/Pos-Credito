import { useEffect, useRef, useState } from 'react'
import BecauseRow from '../components/BecauseRow'
import { releaseState } from '../releases'
import { countTitleOpen } from '../install'
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom'
import { details, season as fetchSeason, img, titleOf, yearOf, isAnime, brRelease, trailerOf, ptRole, GENRES } from '../tmdb'
import Collection from '../components/Collection'
import DubCast from '../components/DubCast'
import Theaters from '../components/Theaters'
import { useScene, sceneText } from '../scenes'
import { maybeInTheaters } from '../cinemas'
import ListSheet from '../components/ListSheet'
import { useAsync } from '../useAsync'
import { useStore, updateTitle, removeTitle, setEpisodes, setMeta } from '../store'
import { useGroupProgress, TogetherLine } from '../components/Together'
import BubbleLine from '../components/Bubble'
import ShareSheet, { SHARE_ICON } from '../components/ShareSheet'
import { summarize, STATUS_PT, fmtDate } from '../tvwatch'
import { useDislikedSet, addDislike, removeDislike } from '../dislike'
import { STATUS, Stars, Icon, HEART, BACK, CHECK, Spinner, ErrorBox, Poster, bar } from '../components/ui'
import { isGuest, needAccount } from '../guest'
import { useSlide } from '../slide'
import { Icone, IconeTexto } from '../components/Icone'

// Sem conta: o que cada toque pede (e qual título guardar depois do cadastro)
const GUEST_STATUS = { quero: 'quero', assistido: 'javi', assistindo: 'episodio', abandonei: 'javi' }

const today = () => new Date().toISOString().slice(0, 10)
export const aired = (ep) => ep.air_date && ep.air_date <= today()
export const toItems = (s) => s.episodes.filter(aired).map((e) => ({ season: e.season_number, episode: e.episode_number, runtime: e.runtime }))

const genreTried = new Set()

export function infoFrom(d, type) {
  return {
    media_type: type,
    tmdb_id: d.id,
    title: titleOf(d),
    poster_path: d.poster_path,
    runtime: type === 'movie' ? d.runtime : d.episode_run_time?.[0] || null,
    total_episodes: type === 'tv' ? d.number_of_episodes : null,
    genre_ids: (d.genres || []).map((g) => g.id),
    anime: isAnime(d),
  }
}

export default function Details() {
  const { type, id } = useParams()
  const nope = useDislikedSet()
  const nav = useNavigate()
  const key = `${type}:${id}`
  const row = useStore((s) => s.titles[key])
  const eps = useStore((s) => s.episodes[id])
  const q = useAsync(() => details(type, id), [type, id])
  const [busy, setBusy] = useState(null)
  const [epsOpen, setEpsOpen] = useState(false)
  const [sceneAsked, setSceneAsked] = useState(false)
  const [sceneOpen, setSceneOpen] = useState(false)
  const guest = isGuest()
  const scene = useScene(type, id, q.data)
  const indicado = useLocation().state
  const [sheet, setSheet] = useState(false)
  const [menu, setMenu] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [moreSyn, setMoreSyn] = useState(false)
  const [listsOpen, setListsOpen] = useState(false)
  const { progress } = useGroupProgress(type === 'tv' ? id : 0)
  const statusRef = useRef(null)
  useSlide(statusRef)
  useEffect(() => { countTitleOpen() }, [type, id]) // o aviso de instalar só aparece depois de 2 títulos abertos (ou 2ª visita)
  useEffect(() => {
    if (q.data && row && !row.genre_ids && !genreTried.has(row.key)) {
      genreTried.add(row.key) // uma tentativa por título, para nunca entrar em ciclo
      setMeta(row.key, { genre_ids: (q.data.genres || []).map((g) => g.id), anime: isAnime(q.data) })
    }
  }, [q.data, row?.key, row?.genre_ids]) // eslint-disable-line react-hooks/exhaustive-deps
  const d = q.data

  // enquanto carrega, o topo já existe: a capa tocada tem para onde se expandir
  if (q.loading && !row) return <div className="page details"><div className="hero" aria-hidden="true" /><Spinner /></div>
  if (!d && !row) return <div className="page"><ErrorBox retry={q.retry}>Não foi possível carregar. Verifique sua internet.</ErrorBox></div>

  const info = d ? infoFrom(d, type) : { media_type: type, tmdb_id: Number(id), title: row.title, poster_path: row.poster_path }
  const disliked = nope.has(`${type}:${id}`)
  const upd = (patch) => {
    // sem conta: guarda no aparelho (needAccount só conta a 1ª marcação e deixa seguir)
    if (guest && needAccount(patch.favorite !== undefined ? 'favorito' : GUEST_STATUS[patch.status] || 'javi')) return
    if (patch.status && disliked) removeDislike(`${type}:${id}`)
    updateTitle(info, patch)
  }
  const watchedCount = Object.keys(eps || {}).length
  const total = d?.number_of_episodes || row?.total_episodes
  const seasons = (d?.seasons || []).filter((s) => s.season_number > 0).concat((d?.seasons || []).filter((s) => s.season_number === 0))
  const prov = d?.['watch/providers']?.results?.BR
  const trailer = type === 'movie' && d ? trailerOf(d) : null

  const provBox = prov && (prov.flatrate || prov.rent || prov.buy) ? (
        <section className="box">
          <h2>Onde assistir no Brasil</h2>
          {[['flatrate', 'Streaming'], ['rent', 'Alugar'], ['buy', 'Comprar']].map(([k, l]) => prov[k] && (
            <div key={k} className="prov">
              <span className="muted sm">{l}</span>
              <div className="provlogos">
                {prov[k].map((p) => <img key={p.provider_id} src={img(p.logo_path, 'w92')} alt={p.provider_name} title={p.provider_name} />)}
              </div>
            </div>
          ))}
          <p className="muted xs">Dados de disponibilidade: JustWatch</p>
        </section>
  ) : null

  async function markSeasons(list, on) {
    if (needAccount('episodio', on ? { info, status: 'assistindo' } : null)) return
    setBusy(on ? 'Marcando…' : 'Desmarcando…')
    try {
      const all = await Promise.all(list.map((s) => fetchSeason(id, s.season_number)))
      setEpisodes(info, all.flatMap(toItems), on)
    } catch {
      alert('Sem internet para buscar os episódios. Tente de novo quando estiver conectado.')
    }
    setBusy(null)
  }

  // filme: classificação, direção e estreia no Brasil
  const { cert, date: brDate } = type === 'movie' && d ? brRelease(d) : {}
  const dirs = type === 'movie' && d ? (d.credits?.crew || []).filter((c) => c.job === 'Director').slice(0, 2) : []
  const rs = releaseState(type, d)
  const soonNow = rs.soon && !rs.early
  // botão principal (antes de marcar): ainda não estreou → Quero assistir; já estreou → Já vi (série: Assistindo)
  const mainStatus = rs.soon ? 'quero' : type === 'tv' ? 'assistindo' : 'assistido'
  return (
    <div className="page details">
      {/* Topo: a imagem de fundo do título ocupa o alto da tela (sem a capa). Sem imagem de fundo, a própria capa ampliada e desfocada */}
      <div className="hero" aria-hidden="true">
        {d?.backdrop_path
          ? <div className="herobg" style={{ backgroundImage: `url(${img(d.backdrop_path, window.innerWidth >= 1024 ? 'w1280' : 'w780')})` }} />
          : info.poster_path && <div className="herobg blur" style={{ backgroundImage: `url(${img(info.poster_path, 'w342')})` }} />}
      </div>
      <div className="dtop">
        <button className="back" onClick={() => nav(-1)} aria-label="Voltar"><Icon d={BACK} /></button>
        <div className="topbtns">
          <button className={`back ${row?.favorite ? 'favon' : ''}`} aria-pressed={!!row?.favorite} aria-label="Favorito"
            onClick={() => upd({ favorite: !row?.favorite })}><Icon d={HEART} size={20} fill={row?.favorite ? 'currentColor' : 'none'} /></button>
          {d && !guest && <button className="back" aria-label="Compartilhar" onClick={() => setSheet(true)}><Icon d={SHARE_ICON} size={20} /></button>}
          <div className="menuwrap">
            <button className="back" onClick={() => setMenu(!menu)} aria-label="Mais opções" aria-expanded={menu}><Icone nome="opcoes" size={20} /></button>
            {menu && (
              <div className="menu" role="menu">
                <button role="menuitem" onClick={() => { setMenu(false); if (!needAccount('lista')) setListsOpen(true) }}><IconeTexto nome="listas" /> Adicionar a uma lista</button>
                {row && <button role="menuitem" className="danger" onClick={() => { setMenu(false); confirm('Remover da sua lista? Os episódios marcados também serão apagados.') && removeTitle(type, id) }}>Remover da minha lista</button>}
              </div>
            )}
          </div>
        </div>
      </div>
      {indicado?.divulgacao && <p className="indicado"><IconeTexto nome="pipoca" /> Indicação do <b>Pós-Crédito</b>{indicado.salvo ? ' · já está no seu Quero assistir' : ''}</p>}
      {indicado?.visitante && <p className="indicado"><IconeTexto nome="confirmar" /> Conta criada! {indicado.salvo === 'quero' ? 'Já está no seu Quero assistir' : indicado.salvo === 'assistido' ? 'Já está marcado como visto' : 'Já está em Assistindo: marque os episódios que viu'}</p>}
      {indicado?.indicadoPor && <p className="indicado"><IconeTexto nome="pipoca" /> Indicado por <b>{indicado.indicadoPor}</b>{indicado.salvo ? ' · já está no seu Quero assistir' : ''}</p>}
      <div className="dhead">
        {/* selos sobre a imagem: cena pós-créditos só no filme e só quando tem (dourado); na série, a situação.
            "Sem cena" e "ainda não sabemos, conte" ficam numa linha discreta abaixo dos botões (pedido do Gui, 15/12/2026) */}
        {d && (
          <div className="dpills">
            {type === 'movie' && scene.loaded && scene.state === 'tem' && <SceneChip scene={scene} type={type} />}
            {type === 'movie' && scene.loaded && scene.note && <span className="scenenote">{scene.note}</span>}
            {type === 'tv' && d.status && <span className={`tvstatus s-${d.status.replace(/\s/g, '')}`}>{STATUS_PT[d.status] || d.status}</span>}
          </div>
        )}
        <h1>{info.title}</h1>
        {d && (
          <p className="dmeta">
            <span>{[type === 'tv' ? 'Série' : 'Filme', yearOf(d),
              type === 'movie' && d.runtime ? `${Math.floor(d.runtime / 60)}h${String(d.runtime % 60).padStart(2, '0')}` : null,
              type === 'tv' && d.number_of_seasons ? `${d.number_of_seasons} temporada${d.number_of_seasons > 1 ? 's' : ''}` : null,
            ].filter(Boolean).join(' · ')}</span>
            {cert && <span className={`cert c-${cert}`} title="Classificação indicativa">{cert}</span>}
            {d.genres?.length > 0 && <span>{d.genres.map((g) => GENRES[g.id] || g.name).join(', ')}</span>}
          </p>
        )}
        {d && (d.vote_count > 0 || !guest) && (
          <div className="drates">
            {d.vote_count > 0 && <span>TMDB ★ {d.vote_average.toFixed(1).replace('.', ',')} <span className="muted">({d.vote_count.toLocaleString('pt-BR')} votos)</span></span>}
            {!guest && <BubbleLine info={info} />}
          </div>
        )}
      </div>

      <div className="dbody">
      <div className="dcol dmine">
      <div className="statusgrid" ref={statusRef}>
        <span className="slide" aria-hidden="true" />
        {STATUS.filter((st) => row?.status === st.id || (soonNow ? st.id === 'quero' : type === 'tv' || st.id === 'quero' || st.id === 'assistido')).map((st) => (
          <button key={st.id} data-slide className={`chip ${row?.status === st.id ? 'on' : ''} ${!row?.status && st.id === mainStatus ? 'main' : ''}`}
            aria-pressed={row?.status === st.id} onClick={() => upd({ status: row?.status === st.id ? null : st.id })}>{st.label}</button>
        ))}
      </div>

      {!row?.status && d && (disliked
        ? <p className="muted xs nopeline"><IconeTexto nome="nao-curto" /> Você não curte este título: ele não aparece nas suas recomendações. <button className="link" onClick={() => removeDislike(`${type}:${id}`)}>Desfazer</button></p>
        : <p className="nopeline"><button className="link muted xs" onClick={() => addDislike({ ...d, id: Number(id) }, type)}><IconeTexto nome="nao-curto" /> Não curto</button></p>)}
      {/* direção e estreia no Brasil: logo abaixo dos botões (antes ficavam espremidos ao lado da capa) */}
      {(dirs.length > 0 || brDate) && (
        <p className="muted sm certrow">
          {dirs.length > 0 && <span>Direção: {dirs.map((c, i) => <span key={c.id}>{i ? ', ' : ''}<Link className="plink" to={`/pessoa/${c.id}`}>{c.name}</Link></span>)}</span>}
          {brDate && <span>{brDate > today() ? 'Estreia' : 'Estreou'} no Brasil em {new Date(brDate + 'T12:00').toLocaleDateString('pt-BR')}</span>}
        </p>
      )}
      {/* cena pós-créditos só em filmes: sem cena ou sem informação, uma linha discreta (série e anime não mostram) */}
      {type === 'movie' && d && scene.loaded && scene.state !== 'tem' && (
        <div className="scenerow">
          <SceneChip scene={scene} type={type} canTell={!sceneAsked && !sceneOpen} onTell={() => { if (!needAccount('cena')) setSceneOpen(true) }} />
        </div>
      )}
      {soonNow && <p className="muted sm soonnote"><IconeTexto nome="ampulheta" /> Ainda não estreou. O “Já vi” libera {type === 'movie' && rs.date ? 'uma semana antes da estreia (para quem vai à pré-estreia)' : 'no dia da estreia'}.</p>}
      {rs.early && row?.status !== 'assistido' && <p className="muted sm soonnote"><IconeTexto nome="ingresso" /> Estreia em {new Date(rs.date + 'T12:00').toLocaleDateString('pt-BR')}. Foi na pré-estreia? Já pode marcar “Já vi”.</p>}
      {trailer && (
        <a className="btn wide trailer" href={trailer} target="_blank" rel="noreferrer"><IconeTexto nome="play" /> Ver trailer</a>
      )}
      {type === 'movie' && d && scene.loaded && !scene.fixed && scene.mine === null && !sceneAsked && (sceneOpen || (type === 'movie' && row?.status === 'assistido' && maybeInTheaters(d))) && (
        <section className="box sceneask">
          <p className="sm"><b><IconeTexto nome="cena" /> {type === 'tv' ? 'Esta série costuma ter cena pós-créditos?' : 'Quantas cenas pós-créditos tinha?'}</b> <span className="muted">Ajuda quem ainda vai ver (sem spoiler).</span></p>
          <div className="btnrow">
            {(type === 'tv' ? [[0, 'Não costuma ter'], [1, 'Costuma ter']] : [[0, 'Nenhuma'], [1, '1'], [2, '2'], [3, '3 ou mais']]).map(([n, l]) => <button key={n} className="btn sm" onClick={() => { scene.vote(n); setSceneAsked(true) }}>{l}</button>)}
            <button className="btn sm ghost" onClick={() => { setSceneAsked(true); setSceneOpen(false) }}>{sceneOpen ? 'Agora não' : 'Não fiquei para ver'}</button>
          </div>
        </section>
      )}
      {type === 'movie' && d && <Theaters d={d} scene={scene.state === 'tem' ? sceneText(scene.count).replace('Tem', 'tem') + (scene.note ? `, ${scene.note.replace('A 2ª', 'a 2ª')}` : '') : null} />}
      {/* M3: "Onde assistir" vem logo depois dos botões, para filme e para série */}
      {provBox}

      {(row?.status === 'assistido' || row?.status === 'abandonei' || row?.rating || row?.notes) && (
        <section className="box rated">
          <div className="ratingrow"><span className="muted sm">Sua nota{row?.rating ? ` · ${String(Number(row.rating)).replace('.', ',')}` : ''}</span><Stars value={row?.rating} onChange={(rating) => upd({ rating })} /></div>
          {row?.status === 'assistido' && (
            <p className="rewatch xs muted">
              {row.rewatch_count ? `Visto ${row.rewatch_count + 1}× · ` : ''}
              <button className="link" onClick={() => upd({ rewatch_count: (row.rewatch_count || 0) + 1 })}>+ Vi de novo</button>
              {row.rewatch_count > 0 && <> · <button className="link" onClick={() => upd({ rewatch_count: row.rewatch_count - 1 })}>desfazer</button></>}
            </p>
          )}
          {row?.notes || noteOpen ? (
            <textarea placeholder="Suas anotações…" defaultValue={row?.notes || ''} key={key} autoFocus={noteOpen && !row?.notes}
              onBlur={(e) => e.target.value !== (row?.notes || '') && upd({ notes: e.target.value })} rows={2} />
          ) : (
            <button className="link" onClick={() => setNoteOpen(true)}>+ Anotação</button>
          )}
        </section>
      )}

      {d && !guest && <TogetherLine info={info} progress={progress} onOpen={() => setSheet(true)} />}
      {type === 'tv' && d && (() => {
        const tv = summarize(d)
        if (!tv.next && !tv.nextSeason) return null
        return (
          <section className="box tvnext">
            {tv.next && (
              <p><span className="muted sm">Próximo episódio</span><br />
                <strong>T{tv.next.s}E{tv.next.e}{tv.next.name && !/^Episódio \d+$/.test(tv.next.name) ? ` · ${tv.next.name}` : ''}</strong>
                {tv.next.date && <span className="muted"> — {fmtDate(tv.next.date)}</span>}</p>
            )}
            {tv.nextSeason && (!tv.next || tv.nextSeason.n !== tv.next.s) && (
              <p><span className="muted sm">Nova temporada</span><br />
                <strong>Temporada {tv.nextSeason.n}</strong>
                <span className="muted"> — {tv.nextSeason.date ? `estreia ${fmtDate(tv.nextSeason.date)}` : 'confirmada, ainda sem data'}</span></p>
            )}
          </section>
        )
      })()}


      {type === 'tv' && total > 0 && watchedCount >= total && !epsOpen ? (
        <section className="box epsdone">
          <div className="between">
            <h2 className="nomb">Episódios</h2>
            <button className="link" onClick={() => setEpsOpen(true)}>Ver episódios ▾</button>
          </div>
          <p className="sm okline"><IconeTexto nome="confirmar" /> Todos os {total} episódios assistidos</p>
        </section>
      ) : type === 'tv' && (
        <section className="box">
          <div className="between">
            <h2>Episódios</h2>
            <span className="muted sm">{watchedCount}{total ? ` de ${total}` : ''} assistidos</span>
          </div>
          {total > 0 && <div className="pbar"><div style={bar(watchedCount / total)} /></div>}
          {d && (
            <div className="btnrow">
              <button className="btn" disabled={!!busy} onClick={() => markSeasons(seasons.filter((s) => s.season_number > 0), true)}>
                <Icon d={CHECK} size={16} /> Marcar série toda
              </button>
              {watchedCount > 0 && (
                <button className="btn ghost" disabled={!!busy}
                  onClick={() => confirm('Desmarcar todos os episódios?') && markSeasons(seasons, false)}>Desmarcar tudo</button>
              )}
            </div>
          )}
          {busy && <p className="muted sm">{busy}</p>}
          {epsOpen && total > 0 && watchedCount >= total && <button className="link" onClick={() => setEpsOpen(false)}>Recolher ▴</button>}
          <ul className="seasons">
            {seasons.map((s) => {
              const n = Object.keys(eps || {}).filter((k) => k.startsWith(`${s.season_number}-`)).length
              const full = s.episode_count > 0 && n >= s.episode_count
              return (
                <li key={s.id}>
                  <Link to={`/t/tv/${id}/temporada/${s.season_number}`} className="season">
                    <Poster path={s.poster_path || info.poster_path} alt={s.name} size="w154" />
                    <div className="grow">
                      <strong>{s.name}</strong>
                      <span className="muted sm">{n} de {s.episode_count} episódios</span>
                      <div className="pbar sm"><div style={bar(s.episode_count ? n / s.episode_count : 0)} /></div>
                    </div>
                  </Link>
                  <button className={`tick ${full ? 'on' : ''}`} disabled={!!busy} aria-label={full ? `Desmarcar ${s.name}` : `Marcar ${s.name} inteira`}
                    onClick={() => markSeasons([s], !full)}><Icon d={CHECK} size={18} /></button>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {type === 'movie' && d?.belongs_to_collection && row?.status === 'assistido' && <Collection col={d.belongs_to_collection} currentId={d.id} />}
      {d && row?.status === 'assistido' && <BecauseRow type={type} d={d} />}
      </div>
      <div className="dcol dinfo">
      {d?.overview && (
        <section className="box">
          <h2>Sinopse</h2>
          <p className={moreSyn ? '' : 'clamp'}>{d.overview}</p>
          {d.overview.length > 220 && <button className="link" onClick={() => setMoreSyn(!moreSyn)}>{moreSyn ? 'ler menos' : 'ler mais'}</button>}
        </section>
      )}
      {type === 'movie' && d?.belongs_to_collection && row?.status !== 'assistido' && <Collection col={d.belongs_to_collection} currentId={d.id} />}

      {/* M3: a dublagem vem antes do elenco original */}
      {d && <DubCast d={d} type={type} />}
      {d?.credits?.cast?.length > 0 && (
        <section className="box">
          <h2>Elenco</h2>
          <div className="hscroll cast">
            {d.credits.cast.slice(0, 15).map((c) => (
              <Link key={c.credit_id} to={`/pessoa/${c.id}`} className="person">
                <Poster path={c.profile_path} alt={c.name} size="w185" captioned />
                <strong>{c.name}</strong>
                <span className="muted xs">{ptRole(c.character)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      </div>
      </div>
      {listsOpen && <ListSheet it={{ media_type: type, tmdb_id: Number(id), title: info.title, poster_path: info.poster_path }} onClose={() => setListsOpen(false)} />}
      {d && <ShareSheet info={info} progress={progress} open={sheet} onClose={() => setSheet(false)} />}
    </div>
  )
}

/** Cena pós-créditos: sempre à vista logo abaixo do nome, em três situações (tem, não tem, ainda não sabemos) */
function SceneChip({ scene, type, canTell, onTell }) {
  if (!scene.loaded) return <p className="scene s-wait" aria-hidden="true">Cena pós-créditos…</p>
  const confirmed = scene.confirm > 0 && <span className="sub"> · confirmado por {scene.confirm} {scene.confirm === 1 ? 'pessoa' : 'pessoas'}</span>
  if (scene.state === 'tem') return <p className="scene s-tem"><IconeTexto nome="cena" /> {type === 'tv' ? 'Costuma ter cena pós-créditos' : sceneText(scene.count)}{confirmed}</p>
  if (scene.state === 'nao') return <p className="scene s-nao">Sem cena pós-créditos{confirmed}</p>
  if (scene.mine !== null || !canTell) return <p className="scene s-q">Cena pós-créditos: ainda não sabemos{scene.mine !== null && <span className="sub"> · {isGuest() ? 'seu aviso conta quando você criar a conta' : 'seu aviso já conta'}</span>}</p>
  return <button type="button" className="scene s-q" onClick={onTell}>Ainda não sabemos, viu {type === 'tv' ? 'a série' : 'o filme'}? Conte</button>
}
