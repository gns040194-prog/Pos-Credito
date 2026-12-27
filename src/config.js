const clean = (v) => (v || '').trim()
// Aceita a URL do Supabase mesmo se vier com /rest/v1/ ou barra no final
const normUrl = (u) => clean(u).replace(/\/(rest|auth)\/v1\/?.*$/, '').replace(/\/+$/, '')

export const TMDB_TOKEN = clean(import.meta.env.VITE_TMDB_TOKEN)
export const SUPABASE_URL = normUrl(import.meta.env.VITE_SUPABASE_URL)
export const SUPABASE_ANON_KEY = clean(import.meta.env.VITE_SUPABASE_ANON_KEY)
export const isConfigured = Boolean(TMDB_TOKEN && SUPABASE_URL && SUPABASE_ANON_KEY)

// Contato do app (política de privacidade e "Fale conosco"). Deixe vazio até ter o e-mail.
export const CONTACT_EMAIL = 'contato@sublu.com.br'

// "Apoiar o desenvolvedor": doação voluntária por Pix, num lugar só (Perfil → última linha). No ar em 21/12/2026, desligado em 24/12/2026.
// Valor livre (o QR não traz valor), não libera nada e não dá vantagem. Some no app instalado pela Play Store
// (regra de pagamentos do Google: só doações de entidades isentas de impostos ficam fora da cobrança da Play).
// Liga e desliga pelo painel (sublu.com.br/painel → Interruptores → Apoio por Pix; interruptor 'pix' em src/flags.js).
// Se o app não conseguir ler o interruptor, o Pix fica escondido. enabled: false tira o Pix do código de vez.
export const SUPPORT = {
  enabled: true,
  pixKey: '254e7fa9-5196-43ce-a806-1da73e216378', // chave aleatória (aparece na tela de qualquer jeito)
  pixName: 'Guilherme Nogueira Souza', // nome no código Pix (no máximo 25 letras)
  pixCity: 'SAO PAULO', // cidade no código Pix (no máximo 15 letras)
  receiver: 'Guilherme Nogueira de Souza', // nome mostrado na tela
  bank: 'Banco Inter',
}

/** Aberto pelo app da Play Store (TWA)? Lá o "Apoie" não aparece por causa das regras de pagamento do Google. */
export function isStoreApp() {
  try {
    if (document.referrer.startsWith('android-app://')) sessionStorage.setItem('poscredito:twa', '1')
    return sessionStorage.getItem('poscredito:twa') === '1'
  } catch { return false }
}
export const supportVisible = () => SUPPORT.enabled && !!SUPPORT.pixKey && !isStoreApp()

// Modo visitante: quem não tem conta pode olhar busca, detalhes, onde assistir, cinemas e cenas pós-créditos.
// Guardar qualquer coisa (Quero assistir, Já vi, episódios, listas, social) pede para criar conta.
// Para desligar: trocar por false (a tela de entrada volta a ser obrigatória).
export const VISITOR_MODE = true

// Link de indicação com a prévia do filme no WhatsApp: poscredito.sublu.com.br/i/<código> (functions/i/[id].js).
// Só existe com o app na Cloudflare Pages. A publicação de lá grava o arquivo previa-ligada.txt ("sim"); o Compartilhar
// confere esse arquivo e, sem ele (GitHub Pages), continua mandando o link antigo (#/indicacao/<código>), que vale sempre.
// false aqui desliga o link novo de vez, mesmo na Cloudflare.
export const LINK_COM_PREVIA = true

// Versão do link de indicação (/i/<código>?v=...). O WhatsApp guarda a prévia de cada endereço: links mandados
// antes de 26/12/2026 ficaram guardados sem a imagem do filme. Com a versão no fim, o endereço é outro e a prévia vem nova.
// Se a prévia mudar de novo e o WhatsApp insistir na antiga, é só trocar este número.
export const VERSAO_PREVIA = '2'

// Chamada de testadores do teste fechado na Google Play (temporária): aviso discreto no Início para quem usa pelo navegador.
// Some no app instalado pela Play, no iPhone/iPad (lá não dá para entrar no teste) e depois do ×.
// Enquanto o aviso aparece, quem está sem conta não vê as boas-vindas com "Criar conta grátis" (um convite por vez).
// Para desligar (quando o app for para a produção): trocar enabled por false. As boas-vindas voltam sozinhas.
export const TESTER_CALL = {
  enabled: true,
  group: 'https://groups.google.com/g/testadores-poscredito',
  test: 'https://play.google.com/apps/testing/br.com.sublu.poscredito',
}
