// No lugar da "tela branca": se uma tela quebrar, mostra um aviso amigável, registra o erro e deixa tentar de novo.
import { Component } from 'react'
import { reportError, reloadIfStale } from '../errors'
import { Icone } from './Icone'

export default class ErrorBoundary extends Component {
  state = { err: null }
  static getDerivedStateFromError(err) { return { err } }
  componentDidCatch(err, info) { if (!reloadIfStale(err)) reportError(err, info?.componentStack?.split('\n').slice(0, 6).join('\n')) }
  // Trocou de tela: tira o aviso. Com `resetKey` (o endereço que a tela mostra; um objeto novo a cada troca,
  // porque o código do endereço se repete quando o # é digitado/aberto direto), espera a tela nova de fato entrar,
  // senão a tela quebrada seria desenhada de novo durante a transição.
  componentDidMount() { this.onNav = () => this.state.err && this.setState({ err: null }); if (this.props.resetKey === undefined) window.addEventListener('hashchange', this.onNav) }
  componentDidUpdate(prev) { if (prev.resetKey !== this.props.resetKey) this.onNav() }
  componentWillUnmount() { window.removeEventListener('hashchange', this.onNav) }
  render() {
    if (!this.state.err) return this.props.children
    return (
      <div className="page errscreen">
        <div className="empty">
          <p className="errface" aria-hidden="true"><Icone nome="rosto-triste" size={52} /></p>
          <p><b>Ops, esta tela deu um tropeço.</b></p>
          <p className="muted sm">Já avisamos a equipe. Sua lista está salva, nada foi perdido.</p>
          <div className="btnrow">
            <button className="btn primary" onClick={() => this.setState({ err: null })}>Tentar de novo</button>
            <button className="btn" onClick={() => { location.hash = '#/'; location.reload() }}>Voltar ao Início</button>
          </div>
        </div>
      </div>
    )
  }
}
