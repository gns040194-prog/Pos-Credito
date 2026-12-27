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

// Personagem da Sublu: o coelho que mora no vazio do monograma (forma oficial de marca/coelho.svg do repositório Sublu,
// só com menos pontos para ficar leve). Em verde Esmeralda sobre o fundo Noite/Mata da marca.
const COELHO = 'M-2 -64.2L-28.1 -49.1L-28.8 -48.7L-29.5 -48.1L-30.1 -47.5L-30.7 -46.8L-31.2 -46.1L-31.7 -45.3L-32 -44.5L-32.3 -43.6L-32.5 -42.8L-32.6 -41.9L-32.6 -41L-32.5 -40.1L-32.3 -39.2L-32.1 -38.3L-31.7 -37.5L-31.3 -36.7L-30.8 -36L-30.2 -35.3L-29.6 -34.6L-28.9 -34.1L-28.1 -33.6L-20 -28.9L12 -10.4L12.9 -9.8L13.7 -8.9L14.3 -8L14.8 -6.9L15 -5.8L15 -0L15 54.1L15.3 55L15.9 55.5L16.8 55.6L51.8 35.4L52.5 35L53.4 34.3L54 33.8L54.7 33L55.1 32.4L55.6 31.6L56 30.8L56.2 29.9L56.4 29.1L56.6 28.2L56.6 27.3L56.6 -56.9L56.7 -58.1L57.1 -59.2L57.6 -60.3L58.4 -61.2L59.3 -62L60.3 -62.5L60.9 -63L61.2 -63.9L60.9 -64.7L50.5 -70.9L49.6 -71.1L48.8 -70.7L48.3 -70L48.2 -69.1L48.2 -67.9L48 -66.8L47.5 -65.7L40 -52.8L38.5 -50.1L37.9 -49.2L37.3 -48.6L36.5 -48.1L35.7 -47.6L34.9 -46.9L22.1 -33.3L21.5 -32.8L20.8 -32.5L19.9 -32.4L19 -32.5L18.3 -32.8L17.7 -33.4L17.2 -34.1L5.2 -61.2L4.7 -62.1L4 -62.9L3.2 -63.5L2.5 -63.9L1.7 -64.3L0.8 -64.5L-0.2 -64.6L-1.1 -64.5L-2 -64.2ZM50.6 9.8L50.5 10.7L50.3 11.5L50 12.3L49.4 13.1L48.8 13.7L48 14.2L47.1 14.5L46.2 14.6L45.3 14.6L44.5 14.3L43.6 13.9L42.9 13.4L42.3 12.8L41.9 12L41.5 11.1L41.4 10.2L41.5 9.3L41.7 8.5L42 7.7L42.6 6.9L43.2 6.3L44 5.8L44.9 5.5L45.8 5.4L46.7 5.5L47.5 5.7L48.4 6L49.1 6.6L49.7 7.2L50.1 8L50.5 8.9ZM34.5 21.6L37.1 21.5L37.9 21.7L38.6 22.2L39 23L39.1 23.9L38.8 24.6L37.6 26.2L37 26.8L36.1 27.1L35.3 26.9L34.5 26.4L33.3 24.7L32.9 23.9L33 23L33.4 22.2L34.1 21.7ZM30.6 9.8L30.6 10.7L30.3 11.5L29.9 12.3L29.4 13.1L28.8 13.7L28 14.2L27.1 14.5L26.2 14.6L25.3 14.6L24.5 14.3L23.6 13.9L22.9 13.4L22.3 12.8L21.9 12L21.5 11.1L21.4 10.2L21.4 9.3L21.7 8.5L22.1 7.7L22.6 6.9L23.2 6.3L24 5.8L24.9 5.5L25.8 5.4L26.7 5.5L27.5 5.7L28.4 6L29.1 6.6L29.7 7.2L30.1 8L30.5 8.9Z'
export const SUBLU = { id: 'sublu', nome: 'Coelho da Sublu', svg: svg(
  `<defs><radialGradient id="sf" cx=".5" cy=".42" r=".7"><stop offset="0" stop-color="#13291f"/><stop offset="1" stop-color="#07110e"/></radialGradient>` +
  `<linearGradient id="sv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34d399"/><stop offset="1" stop-color="#10b981"/></linearGradient></defs>` +
  `<rect width="64" height="64" fill="url(#sf)"/>` +
  `<path transform="translate(26.85 34.8) scale(.36)" fill="url(#sv)" fill-rule="evenodd" d="${COELHO}"/>`) }

export const TODOS = [SUBLU, ...AVATARES]
const POR_ID = Object.fromEntries(TODOS.map((a) => [a.id, a]))
export const avatarPronto = (id) => POR_ID[id] || null
// Cada desenho vira uma imagem própria (assim os degradês de um não se misturam com os de outro na mesma tela)
const URLS = {}
export const avatarUrl = (id) => (POR_ID[id] ? (URLS[id] ||= 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(POR_ID[id].svg)) : null)
