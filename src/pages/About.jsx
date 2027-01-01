// Sobre: privacidade, termos e versão (tutorial, sugestões e contato ficam no topo do Perfil)
import { useNavigate } from 'react-router-dom'
import { Row, Group } from '../components/Settings'
import { Icon, BACK } from '../components/ui'
import { Icone } from '../components/Icone'

const GUIAS = [
  ['cena', 'Tem cena pós-créditos?', '/cena-pos-creditos'],
  ['importar', 'Quem veio do TV Time', '/alternativa-tv-time'],
  ['minha-lista', 'Como organizar séries e filmes', '/organizar-series'],
]

export default function About() {
  const nav = useNavigate()
  return (
    <div className="page profile">
      <div className="dtop"><button className="back static" onClick={() => nav(-1)} aria-label="Voltar"><Icon d={BACK} /></button></div>
      <div className="phero about">
        <img src="./simbolo.svg" alt="" width="64" height="64" />
        <h1 className="h-sm">Pós-Crédito</h1>
        <span className="muted xs">Versão de {new Date(__BUILD_DATE__).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</span>
      </div>
      <Group>
        <Row icon="cadeado" title="Política de privacidade" onClick={() => nav('/privacidade')} chevron />
        <Row icon="documento" title="Termos de uso" onClick={() => nav('/termos')} chevron />
      </Group>
      {/* Links de verdade (<a>): são as páginas de texto de public/, que o Google também lê por aqui */}
      <Group title="Guias">
        {GUIAS.map(([icon, title, href]) => (
          <li key={href}>
            <a className="srow" href={href}>
              <span className="sicon" aria-hidden="true"><Icone nome={icon} size={20} /></span>
              <span className="grow"><span className="stitle">{title}</span></span>
              <span className="chev"><Icone nome="avancar" size={18} /></span>
            </a>
          </li>
        ))}
      </Group>
      <a className="sublu" href="https://sublu.com.br" target="_blank" rel="noopener">
        <img src="./por-sublu.svg" alt="por Sublu" height="46" />
        <span className="muted xs">Simples, Útil, Bonito, Leve e Único</span>
      </a>
      <footer className="credits">
        <img src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg" alt="TMDB" height="14" />
        <p className="muted xs">Este app usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.</p>
        <p className="muted xs">Dubladores: Dublagem Wiki (CC BY-SA). Cinemas: Ingresso.com.</p>
      </footer>
    </div>
  )
}
