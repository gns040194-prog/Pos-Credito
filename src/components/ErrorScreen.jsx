// No lugar da "tela branca": se uma tela quebrar, mostra um aviso amigável, registra o erro e deixa tentar de novo.
import { Component } from 'react'
import { reportError, reloadIfStale } from '../errors'

export default class ErrorBoundary extends Component {
  state = { err: null }
  static getDerivedStateFromError(err) { return { err } }
  componentDidCatch(err, info) { if (!reloadIfStale(err)) reportError(err, info?.componentStack?.split('\n').slice(0, 6).join('\n')) }
  componentDidMount() { this.onNav = () => this.state.err && this.setState({ err: null }); window.addEventListener('hashchange', this.onNav) }
  componentWillUnmount() { window.removeEventListener('hashchange', this.onNav) }
  render() {
    if (!this.state.err) return this.props.children
    return (
      <div className="page errscreen">
        <div className="empty">
          <p className="errface" aria-hidden="true">😵‍💫</p>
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
