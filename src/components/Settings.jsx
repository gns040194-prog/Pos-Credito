// Linhas e blocos das telas de Perfil, Minha conta e Sobre
import { Icone, temIcone } from './Icone'
export function Row({ icon, title, sub, onClick, danger, right, children, chevron }) {
  const body = (
    <>
      <span className="sicon" aria-hidden="true">{temIcone(icon) ? <Icone nome={icon} size={20} /> : icon}</span>
      <span className="grow"><span className="stitle">{title}</span>{sub && <span className="muted xs">{sub}</span>}</span>
      {right}
      {chevron && <span className="chev"><Icone nome="avancar" size={18} /></span>}
    </>
  )
  return (
    <li>
      {/* Sem ação, a linha só informa: nada de botão que não faz nada */}
      {onClick ? <button className={`srow ${danger ? 'danger' : ''}`} onClick={onClick}>{body}</button>
        : <div className={`srow static ${danger ? 'danger' : ''}`}>{body}</div>}
      {children}
    </li>
  )
}

export function Group({ title, children }) {
  return (
    <section className="sgroup">
      {title && <h3 className="sgtitle">{title}</h3>}
      <ul className="settings">{children}</ul>
    </section>
  )
}
