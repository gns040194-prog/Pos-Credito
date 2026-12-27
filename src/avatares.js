// Avatares prontos do Perfil, desenhados para a Sublu (nada copiado de bibliotecas prontas).
// Traço Sublu: formas simples e arredondadas, cores chapadas, sem contorno. Grade de 64 x 64.
// A pessoa escolhe um destes, uma foto própria ou fica só com a letra do apelido.
// Guardado no perfil como 'a1'…'a10', 'sublu' ou 'foto:<número>'.

const ROSTO = '#2a1d1a'
const olhos = (y = 29) => `<circle cx="27.5" cy="${y}" r="1.5" fill="${ROSTO}"/><circle cx="36.5" cy="${y}" r="1.5" fill="${ROSTO}"/>`
const sorriso = (y = 34, cor = ROSTO) => `<path d="M28.5 ${y} Q32 ${y + 3} 35.5 ${y}" fill="none" stroke="${cor}" stroke-width="1.6" stroke-linecap="round"/>`
const corpo = (cor) => `<path d="M9 64 C9 51 19 45 32 45 C45 45 55 51 55 64 Z" fill="${cor}"/>`
const pescoco = (pele) => `<rect x="27" y="36" width="10" height="11" rx="4" fill="${pele}"/>`
const cabeca = (pele, cy = 28, rx = 12, ry = 13) => `<ellipse cx="32" cy="${cy}" rx="${rx}" ry="${ry}" fill="${pele}"/>`
const fundo = (cor) => `<rect width="64" height="64" fill="${cor}"/>`
const svg = (miolo) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true">${miolo}</svg>`

export const AVATARES = [
  { id: 'a1', nome: 'Cabelo black', svg: svg(
    fundo('#ff8a7a') + corpo('#f5c451') + `<circle cx="32" cy="23" r="19" fill="#1d1412"/>` + pescoco('#6f4431') + cabeca('#6f4431') +
    `<circle cx="19.5" cy="32" r="2" fill="#f5c451"/><circle cx="44.5" cy="32" r="2" fill="#f5c451"/>` + olhos() + sorriso(34, '#f3d3c4')) },
  { id: 'a2', nome: 'Topete e barba', svg: svg(
    fundo('#2f6f7a') + corpo('#e5e7eb') + pescoco('#f2c9a7') + cabeca('#f2c9a7') +
    `<path d="M20.5 30 C21 40 26 42.5 32 42.5 C38 42.5 43 40 43.5 30 C41 35.5 37 37.5 32 37.5 C27 37.5 23 35.5 20.5 30 Z" fill="#7a5236"/>` +
    `<path d="M19.6 26 C18.5 13 26 8.5 34 9 C42 9.5 46.5 15 44.4 26 C42.5 19.5 37.5 17 32 17.5 C26 18 22 20.5 19.6 26 Z" fill="#5a3a26"/>` + olhos() + sorriso(33.5, '#3a2416')) },
  { id: 'a3', nome: 'Vó de óculos', svg: svg(
    fundo('#f5c451') + corpo('#b4466b') + `<circle cx="32" cy="12.5" r="6" fill="#ecebe7"/>` + pescoco('#e0a982') + cabeca('#e0a982') +
    `<path d="M19.6 27 C19 16 25.5 12.5 32 12.5 C38.5 12.5 45 16 44.4 27 C42.5 20.5 37.5 18.5 32 18.5 C26.5 18.5 21.5 20.5 19.6 27 Z" fill="#ecebe7"/>` +
    olhos() + `<g fill="none" stroke="#3b2a22" stroke-width="1.4"><circle cx="27.5" cy="29" r="3.8"/><circle cx="36.5" cy="29" r="3.8"/><path d="M31.3 29 H32.7"/></g>` + sorriso(34.5)) },
  { id: 'a4', nome: 'Vô de bigode', svg: svg(
    fundo('#2bb58a') + corpo('#1f3a5f') + pescoco('#4e2f22') + cabeca('#4e2f22') +
    `<ellipse cx="20.6" cy="25" rx="2.6" ry="5" fill="#d9d6d0"/><ellipse cx="43.4" cy="25" rx="2.6" ry="5" fill="#d9d6d0"/>` + olhos(28) +
    `<path d="M26.5 33.3 C28.8 31.3 31 32.2 32 33 C33 32.2 35.2 31.3 37.5 33.3 C35.3 34.8 33.2 34.4 32 33.9 C30.8 34.4 28.7 34.8 26.5 33.3 Z" fill="#ecebe7"/>` + sorriso(36, '#e9c6b4')) },
  { id: 'a5', nome: 'Cabelo roxo', svg: svg(
    fundo('#c4b5fd') + corpo('#1f2937') + pescoco('#c68660') + cabeca('#c68660') +
    `<path d="M19.6 26.5 C18.5 14 26.5 9 33.5 9.5 C41.5 10 46.5 15 44.5 22.5 C40 18 33.5 20.5 27 17 C25 20.5 22 22.5 19.6 26.5 Z" fill="#7c3aed"/>` +
    `<circle cx="44" cy="31" r="1.4" fill="#e5e7eb"/>` + olhos() + sorriso()) },
  { id: 'a6', nome: 'Lenço', svg: svg(
    fundo('#9f1239') + corpo('#0f9f8f') + `<path d="M15.5 35 C14.5 16 23.5 10 32 10 C40.5 10 49.5 16 48.5 35 C48.5 45 42 51 32 51 C22 51 15.5 45 15.5 35 Z" fill="#0f9f8f"/>` +
    cabeca('#a0684a', 30, 10.5, 12) + olhos(30) + sorriso(35.5, '#f3d3c4')) },
  { id: 'a7', nome: 'Tranças', svg: svg(
    fundo('#fb923c') + corpo('#f8fafc') +
    `<g stroke="#1d1412" stroke-width="3.2" stroke-linecap="round"><path d="M21 22 L18.5 41"/><path d="M24 20 L22.5 42"/><path d="M43 22 L45.5 41"/><path d="M40 20 L41.5 42"/></g>` +
    pescoco('#8a5a3c') + cabeca('#8a5a3c') +
    `<path d="M20 24 C20 14 26 10.5 32 10.5 C38 10.5 44 14 44 24 C40.5 18.5 36 17.5 32 17.5 C28 17.5 23.5 18.5 20 24 Z" fill="#1d1412"/>` + olhos() + sorriso(34, '#f3d3c4')) },
  { id: 'a8', nome: 'Franja', svg: svg(
    fundo('#f9a8d4') + corpo('#fde68a') + `<path d="M18 27 C18 14 25 9.5 32 9.5 C39 9.5 46 14 46 27 L46 45 L18 45 Z" fill="#141414"/>` +
    pescoco('#f0c8a0') + cabeca('#f0c8a0') + `<path d="M19.8 24.5 C19.5 15.5 25.5 12.5 32 12.5 C38.5 12.5 44.5 15.5 44.2 24.5 Z" fill="#141414"/>` +
    `<g stroke="${ROSTO}" stroke-width="1.6" stroke-linecap="round"><path d="M25.8 29.3 Q27.5 28 29.2 29.3"/><path d="M34.8 29.3 Q36.5 28 38.2 29.3"/></g>` + sorriso()) },
  { id: 'a9', nome: 'Cachos e óculos', svg: svg(
    fundo('#60a5fa') + corpo('#0f172a') +
    `<g fill="#2a1a12"><circle cx="21.5" cy="20" r="5.5"/><circle cx="26" cy="14.5" r="5.5"/><circle cx="32" cy="12.5" r="5.5"/><circle cx="38" cy="14.5" r="5.5"/><circle cx="42.5" cy="20" r="5.5"/></g>` +
    pescoco('#b07650') + cabeca('#b07650') + olhos() +
    `<g fill="none" stroke="#111827" stroke-width="1.5"><rect x="23.3" y="25.6" width="8.2" height="6.6" rx="2"/><rect x="32.5" y="25.6" width="8.2" height="6.6" rx="2"/></g>` + sorriso(35)) },
  { id: 'a10', nome: 'Ruiva', svg: svg(
    fundo('#0f9f8f') + corpo('#fef3c7') +
    `<path d="M16 30 C14 16 23 8.5 32 8.5 C41 8.5 50 16 48 30 C50 38 47.5 44 44 46 L20 46 C16.5 44 14 38 16 30 Z" fill="#c2410c"/>` +
    pescoco('#f6d2b8') + cabeca('#f6d2b8') + `<path d="M19.8 25 C19.5 15 27 10.5 33.5 10.8 C40.5 11 45.5 16 44.2 24 C40 18 31.5 17 19.8 25 Z" fill="#c2410c"/>` +
    `<g fill="#c47a52"><circle cx="24.5" cy="32.3" r=".7"/><circle cx="26.5" cy="33.3" r=".7"/><circle cx="23.6" cy="34" r=".7"/><circle cx="39.5" cy="32.3" r=".7"/><circle cx="37.5" cy="33.3" r=".7"/><circle cx="40.4" cy="34" r=".7"/></g>` +
    olhos() + sorriso()) },
]

// Personagem da Sublu: o verde-mar e o ponto dourado do logo, em forma de amigo que assiste junto.
export const SUBLU = { id: 'sublu', nome: 'Personagem da Sublu', svg: svg(
  `<defs><linearGradient id="sbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d2420"/><stop offset="1" stop-color="#061512"/></linearGradient>` +
  `<linearGradient id="sverde" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34d399"/><stop offset="1" stop-color="#0f9f8f"/></linearGradient></defs>` +
  `<rect width="64" height="64" fill="url(#sbg)"/>` +
  `<path d="M14 46 C14 31 22 22 32 22 C42 22 50 31 50 46 C50 56 42 60 32 60 C22 60 14 56 14 46 Z" fill="url(#sverde)"/>` +
  `<path d="M28 22.5 C26 16.5 31 12.5 35.5 15" fill="none" stroke="#34d399" stroke-width="3.2" stroke-linecap="round"/>` +
  `<circle cx="47" cy="16" r="4.2" fill="#fbbf24"/>` +
  `<ellipse cx="26" cy="40" rx="4.2" ry="4.8" fill="#fff"/><ellipse cx="38" cy="40" rx="4.2" ry="4.8" fill="#fff"/>` +
  `<circle cx="27" cy="41" r="2.2" fill="#062a24"/><circle cx="39" cy="41" r="2.2" fill="#062a24"/>` +
  `<circle cx="27.8" cy="40" r=".8" fill="#fff"/><circle cx="39.8" cy="40" r=".8" fill="#fff"/>` +
  `<path d="M28 49 Q32 53 36 49" fill="none" stroke="#062a24" stroke-width="2" stroke-linecap="round"/>` +
  `<circle cx="21" cy="47.5" r="2.2" fill="#fbbf24" opacity=".35"/><circle cx="43" cy="47.5" r="2.2" fill="#fbbf24" opacity=".35"/>`) }

export const TODOS = [SUBLU, ...AVATARES]
const POR_ID = Object.fromEntries(TODOS.map((a) => [a.id, a]))
export const avatarPronto = (id) => POR_ID[id] || null
// Cada desenho vira uma imagem própria (assim os degradês de um não se misturam com os de outro na mesma tela)
const URLS = {}
export const avatarUrl = (id) => (POR_ID[id] ? (URLS[id] ||= 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(POR_ID[id].svg)) : null)
