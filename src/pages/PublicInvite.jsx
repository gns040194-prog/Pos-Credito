// Prévia de um link (indicação, Assistir junto, Escolher juntos) para quem ainda NÃO tem conta:
// mostra o título e quem convidou, e só depois convida para criar a conta.
import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { details, img, yearOf, brRelease, trailerOf, GENRES } from '../tmdb'
import { PROMO_FLAG, promoType } from '../divulga'
import { maybeInTheaters } from '../cinemas'
import { ribbonDate, todayBR } from '../releases'
import { IconeTexto } from '../components/Icone'

/** Onde assistir no Brasil, resumido para a prévia: streaming (ou alugar/comprar) e só "Nos cinemas", sem dizer qual */
function whereToWatch(d, isTv) {
  const prov = d?.['watch/providers']?.results?.BR || {}
  const seen = new Set()
  const list = (prov.flatrate || [...(prov.rent || []), ...(prov.buy || [])]).filter((x) => !seen.has(x.provider_id) && seen.add(x.provider_id)).slice(0, 8)
  let cine = null
  if (!isTv && d && maybeInTheaters(d)) {
    const date = brRelease(d).date || d.release_date
    cine = date && date > todayBR() ? `Nos cinemas a partir de ${ribbonDate(date)}` : 'Nos cinemas'
  }
  if (!list.length && !cine) return null
  return { cine, list, label: prov.flatrate ? 'No streaming' : 'Para alugar ou comprar' }
}

const KIND_TEXT = {
  indicacao: (p, isTv) => <><IconeTexto nome="pipoca" /> <b>{p.from_name}</b> te indicou {isTv ? 'esta série' : 'este filme'}</>,
  convite: (p) => <><IconeTexto nome="juntos" /> <b>{p.from_name}</b> quer assistir junto com você</>,
  // link de divulgação: sem o nome de ninguém e sem bolha
  divulga: () => <><IconeTexto nome="pipoca" /> Indicação do <b>Pós-Crédito</b></>,
}

export default function PublicInvite({ kind, id, onAuth }) {
  const [p, setP] = useState(undefined) // dados do convite
  const [d, setD] = useState(null) // detalhes do título
  useEffect(() => {
    if (kind === 'divulga') {
      // não pergunta nada ao servidor: o título vem do endereço (filme/123) e os dados, do TMDB
      try { localStorage.setItem(PROMO_FLAG, '1') } catch { /* ignora */ }
      const [tipo, tmdb] = id.split('/')
      const media = promoType(tipo)
      details(media, tmdb).then((x) => { setD(x); setP({ media_type: media, tmdb_id: Number(tmdb), title: x.title || x.name, poster_path: x.poster_path }) }, () => setP(null))
      return
    }
    try { sessionStorage.setItem('poscredito:veioDoConvite', kind) } catch { /* ignora */ }
    supabase.rpc('invite_preview', { p_kind: kind, p_id: id }).then(({ data, error }) => setP(error ? null : data))
  }, [kind, id])
  useEffect(() => { if (p?.tmdb_id && kind !== 'divulga') details(p.media_type, p.tmdb_id).then(setD, () => {}) }, [p, kind])

  const cta = (
    <section className="pi-cta">
      <img src="./simbolo.svg" alt="" width="52" height="52" />
      <strong>Pós-Crédito</strong>
      <p>Organize o que você já viu e o que quer ver — filmes, séries e animes — com quem você gosta.</p>
      <p className="xs">Não exibimos filmes: mostramos onde assistir. Grátis e sem anúncios.</p>
      <button className="btn primary wide" onClick={() => onAuth('criar')}>Criar conta grátis</button>
      <button className="link" onClick={() => onAuth('entrar')}>Já tenho conta → Entrar</button>
    </section>
  )
  const foot = (
    <footer className="pi-foot muted xs">
      <a href="#/privacidade">Privacidade</a> · <a href="#/termos">Termos</a> · Este app usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.
    </footer>
  )

  if (p === undefined) return <div className="pi"><div className="spinner" /></div>
  if (!p) return <div className="pi"><div className="pi-body"><p className="pi-from">{kind === 'divulga' ? 'Não foi possível abrir este título agora. 😕' : 'Este convite não existe mais. 😕'}</p>{cta}{foot}</div></div>

  if (kind === 'juntos') {
    return (
      <div className="pi">
        <div className="pi-body">
          <p className="pi-from"><IconeTexto nome="match" /> <b>{p.from_name}</b> quer escolher algo para assistir com você</p>
          <h1 className="pi-title">Escolher juntos</h1>
          <p className="pi-syn">Cada um arrasta as capas — ← não · curti → — e o que todo mundo curtir vira <b>match</b>. Chega de passar meia hora decidindo o que ver. 😄</p>
          {cta}{foot}
        </div>
      </div>
    )
  }

  const isTv = p.media_type === 'tv'
  const title = d?.title || d?.name || p.title
  const { cert } = d && !isTv ? brRelease(d) : { cert: null }
  const trailer = d && !isTv ? trailerOf(d) : null
  // onde assistir: só no link de divulgação (pedido do dono do app)
  const where = kind === 'divulga' ? whereToWatch(d, isTv) : null
  const meta = d ? [yearOf(d), isTv ? (d.number_of_seasons ? `${d.number_of_seasons} temporada${d.number_of_seasons > 1 ? 's' : ''}` : null) : d.runtime ? `${Math.floor(d.runtime / 60)}h${String(d.runtime % 60).padStart(2, '0')}` : null].filter(Boolean).join(' · ') : ''
  return (
    <div className="pi">
      {d?.backdrop_path && <div className="pi-bg" style={{ backgroundImage: `url(${img(d.backdrop_path, 'w780')})` }} />}
      <div className="pi-body">
        <p className="pi-from">{KIND_TEXT[kind](p, isTv)}</p>
        <div className="pi-head">
          <img className="pi-poster" src={img(d?.poster_path || p.poster_path, 'w342')} alt="" />
          <div>
            <h1 className="pi-title">{title}</h1>
            <p className="muted sm">{[isTv ? 'Série' : 'Filme', meta].filter(Boolean).join(' · ')}</p>
            {d?.genres?.length > 0 && <p className="muted sm">{d.genres.map((g) => GENRES[g.id] || g.name).join(', ')}</p>}
            <p className="sm pi-badges">
              {cert && <span className={`cert c-${cert}`} title="Classificação indicativa">{cert}</span>}
              {d?.vote_count > 0 && <span>TMDB ★ {d.vote_average.toFixed(1).replace('.', ',')}</span>}
            </p>
          </div>
        </div>
        {trailer && <a className="btn wide trailer" href={trailer} target="_blank" rel="noreferrer"><IconeTexto nome="play" /> Ver trailer</a>}
        {where && (
          <section className="pi-where">
            <b>Onde assistir</b>
            {where.cine && <p className="pi-cine"><IconeTexto nome="filme" /> {where.cine}</p>}
            {where.list.length > 0 && (
              <div className="prov">
                <span className="muted sm">{where.label}</span>
                <div className="provlogos">{where.list.map((x) => <img key={x.provider_id} src={img(x.logo_path, 'w92')} alt={x.provider_name} title={x.provider_name} />)}</div>
              </div>
            )}
            <p className="muted xs">Dados de disponibilidade: JustWatch</p>
          </section>
        )}
        {d?.overview && <p className="pi-syn">{d.overview}</p>}
        {cta}{foot}
      </div>
    </div>
  )
}
