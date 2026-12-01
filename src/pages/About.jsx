// Sobre: tutorial, privacidade, termos, contato e versão
import { useNavigate } from 'react-router-dom'
import { CONTACT_EMAIL, supportVisible } from '../config'
import { Row, Group } from '../components/Settings'
import { Icon, BACK } from '../components/ui'

export default function About() {
  const nav = useNavigate()
  return (
    <div className="page profile">
      <div className="dtop"><button className="back static" onClick={() => nav(-1)} aria-label="Voltar"><Icon d={BACK} /></button></div>
      <div className="phero about">
        <img src="./icon.svg" alt="" width="64" height="64" />
        <h1 className="h-sm">Pós-Crédito</h1>
        <span className="muted xs">Versão de {new Date(__BUILD_DATE__).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</span>
      </div>
      <Group>
        <Row icon="🎓" title="Ver tutorial de novo" sub="E deixar o app com a sua cara" onClick={() => window.dispatchEvent(new Event('poscredito:tutorial'))} />
        <Row icon="💡" title="Sugestões e problemas" sub="Mande ideias, avise de erros, acompanhe o andamento" onClick={() => nav('/sugestoes')} chevron />
        {supportVisible() && <Row icon="☕" title="Apoie o desenvolvimento" sub="Ajuda voluntária por Pix" onClick={() => nav('/apoie')} chevron />}
        {CONTACT_EMAIL && <Row icon="💬" title="Fale conosco" sub="Dúvidas, ideias ou problemas" onClick={() => (location.href = `mailto:${CONTACT_EMAIL}?subject=Pós-Crédito`)} />}
      </Group>
      <Group>
        <Row icon="🔒" title="Política de privacidade" onClick={() => nav('/privacidade')} chevron />
        <Row icon="📄" title="Termos de uso" onClick={() => nav('/termos')} chevron />
      </Group>
      <a className="sublu" href="https://sublu.com.br" target="_blank" rel="noopener">
        <span className="muted xs">Um app</span>
        <img src="./sublu-wordmark-white.svg" alt="Sublu" height="22" />
        <span className="muted xs">· Simples, Útil, Bonito, Leve e Único</span>
      </a>
      <footer className="credits">
        <img src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg" alt="TMDB" height="14" />
        <p className="muted xs">Este app usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.</p>
        <p className="muted xs">Dubladores: Dublagem Wiki (CC BY-SA). Cinemas: Ingresso.com.</p>
      </footer>
    </div>
  )
}
