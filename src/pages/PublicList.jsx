// Lista compartilhada por link (poscredito.sublu.com.br/l/<código> ou #/lista-publica/<código>):
// qualquer pessoa com o link vê o nome da lista, quem fez e os títulos — sem conta e sem entrar na bolha de ninguém.
// Quem recebe pode agir sem sair da página: "Quero assistir" em cada título, "Copiar esta lista" inteira
// e um anel verde nos títulos que a pessoa já assistiu (comparado com as marcações dela, no aparelho).
// Fora do app (quem ainda não tem conta), os botões levam ao convite para criar a conta, como na prévia dos convites.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchPublicList } from '../listShare'
import { img } from '../tmdb'
import { createList, toggleInList, updateTitle, useStore } from '../store'
import { isGuest, needAccount } from '../guest'
import { toast } from '../components/Toast'
import { IconeTexto } from '../components/Icone'

export default function PublicList({ token: tokenProp, onAuth }) {
  const params = useParams()
  const token = tokenProp || params.token
  const [p, setP] = useState(undefined) // dados da lista pública
  const [copied, setCopied] = useState(false)
  const mine = useStore((s) => s.titles || {}) // marcações de quem está vendo (conta ou aparelho)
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

  // Sem conta (página fora do app): qualquer ação começa criando a conta; o link da lista fica guardado e reabre depois do cadastro.
  const quero = (it) => {
    if (onAuth) { onAuth('criar'); return }
    const info = { media_type: it.media_type, tmdb_id: it.tmdb_id, title: it.title, poster_path: it.poster_path }
    if (isGuest() && needAccount('quero', { info, status: 'quero' })) return
    updateTitle(info, { status: 'quero' })
    toast('Entrou no seu Quero assistir 🍿')
  }
  const copiar = () => {
    if (onAuth) { onAuth('criar'); return }
    if (isGuest() && needAccount('lista')) return
    const id = createList(p.name, p.emoji || null)
    if (!id) return
    for (const it of itens) toggleInList(id, { media_type: it.media_type, tmdb_id: it.tmdb_id, title: it.title, poster_path: it.poster_path })
    setCopied(true)
    toast('Lista copiada 📋')
    location.hash = `#/lista/${id}`
  }

  return corpo(
    <>
      <p className="pi-from"><IconeTexto nome="pipoca" /> Lista de <b>{p.from_name}</b> no Pós-Crédito</p>
      <h1 className="pi-title">{p.emoji || '📋'} {p.name}</h1>
      <p className="muted sm">{itens.length} título{itens.length === 1 ? '' : 's'}</p>
      {!!itens.length && (
        <p><button className="btn primary" disabled={copied} onClick={copiar}>{copied ? '✓ Lista copiada' : '📋 Copiar esta lista'}</button></p>
      )}
      {!itens.length && <p className="muted">A lista está vazia por enquanto.</p>}
      <div className="grid">
        {itens.map((it) => {
          const st = mine[`${it.media_type}:${it.tmdb_id}`]?.status
          const visto = st === 'assistido'
          const capa = (
            <>
              <span className="plwrap">
                {it.poster_path ? <img src={img(it.poster_path, 'w342')} alt="" loading="lazy" /> : <span className="plsem">Sem capa</span>}
                {visto && <i className="plribbon">✓ Já vi</i>}
              </span>
              <p>{it.title}</p>
            </>
          )
          const acao = visto
            ? <span className="plst ok">✓ Você já assistiu</span>
            : st
              ? <span className="plst muted">✓ Na sua lista</span>
              : <button className="plq" onClick={(e) => { e.preventDefault(); e.stopPropagation(); quero(it) }}>＋ Quero assistir</button>
          return (
            <div key={`${it.media_type}:${it.tmdb_id}`} className={`plitem${visto ? ' jav' : ''}`}>
              {onAuth ? capa : <Link className="plgo" to={`/t/${it.media_type}/${it.tmdb_id}`}>{capa}</Link>}
              {acao}
            </div>
          )
        })}
      </div>
    </>,
  )
}
