// Ícone do acervo da Sublu (src/icones.js). Segue a cor do texto, então funciona no tema claro e no escuro.
// size: número em px, ou '1.1em' para acompanhar o tamanho do texto ao redor.
// label: só quando o ícone sozinho diz algo (sem label ele fica escondido do leitor de tela).
import { ICONES } from '../icones'

export function Icone({ nome, size = 22, className = '', label }) {
  const desenho = ICONES[nome]
  if (!desenho) return null
  return (
    <svg className={`icone ${className}`.trim()} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round" data-icone={nome}
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'}
      dangerouslySetInnerHTML={{ __html: desenho }} />
  )
}

/** Ícone no meio de um texto (mesma altura da letra) */
export const IconeTexto = ({ nome, className }) => <Icone nome={nome} size="1.15em" className={`icotxt ${className || ''}`} />

export const temIcone = (nome) => typeof nome === 'string' && nome in ICONES
