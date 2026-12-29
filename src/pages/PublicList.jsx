// Lista compartilhada por link (poscredito.sublu.com.br/l/<código> ou #/lista-publica/<código>):
// qualquer pessoa com o link vê o nome da lista, quem fez e os títulos — sem conta e sem entrar na bolha de ninguém.
// Fora do app (quem ainda não tem conta), mostra também o convite para criar a conta, como na prévia dos convites.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchPublicList } from '../listShare'
import { img } from '../tmdb'
import { IconeTexto } from '../components/Icone'

export default function PublicList({ token: tokenProp, onAuth }) {
  const params = useParams()
  const token = tokenProp || params.token
  const [p, setP] = useState(undefined) // dados da lista pública
  useEffect(() => {
    let live = true
    setP(undefined)
    fetchPublicList(token).then((d) => live && setP(d), () => live && setP(null))
    return () => (live = false)
  }, [token])

  const cta = onAuth && (
    <section className="pi-cta">
      <img src="./simbolo.svg" alt="" width="52" height="52" />
      <strong>Pós-Crédito</strong>
      <p>Organize o que você já viu e o que quer ver — filmes, séries e animes — com quem você gosta.</p>
      <p className="xs">Não exibimos filmes: mostramos onde assistir. Grátis e sem anúncios.</p>
      <button className="btn primary wide" onClick={() => onAuth('criar')}>Criar conta grátis</button>
      <button className="link" onClick={() => onAuth('entrar')}>Já tenho conta → Entrar</button>
    </section>
  )
  const foot = onAuth && (
    <footer className="pi-foot muted xs">
      <a href="#/privacidade">Privacidade</a> · <a href="#/termos">Termos</a> · Este app usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.
    </footer>
  )

  const corpo = (filho) => (onAuth ? <div className="pi"><div className="pi-body">{filho}{cta}{foot}</div></div> : <div className="page">{filho}</div>)

  if (p === undefined) return onAuth ? <div className="pi"><div className="spinner" /></div> : <div className="page"><div className="spinner" /></div>
  if (!p) return corpo(<p className="pi-from">Este link de lista não vale mais. 😕 Quem compartilhou pode ter desligado o link.</p>)

  const itens = Array.isArray(p.items) ? p.items : []
  return corpo(
    <>
      <p className="pi-from"><IconeTexto nome="pipoca" /> Lista de <b>{p.from_name}</b> no Pós-Crédito</p>
      <h1 className="pi-title">{p.emoji || '📋'} {p.name}</h1>
      <p className="muted sm">{itens.length} título{itens.length === 1 ? '' : 's'}</p>
      {!itens.length && <p className="muted">A lista está vazia por enquanto.</p>}
      <div className="grid">
        {itens.map((it) => {
          const capa = (
            <>
              {it.poster_path ? <img src={img(it.poster_path, 'w342')} alt="" loading="lazy" /> : <span className="plsem">Sem capa</span>}
              <p>{it.title}</p>
            </>
          )
          return onAuth
            ? <div key={`${it.media_type}:${it.tmdb_id}`} className="plitem">{capa}</div>
            : <Link key={`${it.media_type}:${it.tmdb_id}`} className="plitem" to={`/t/${it.media_type}/${it.tmdb_id}`}>{capa}</Link>
        })}
      </div>
    </>,
  )
}
