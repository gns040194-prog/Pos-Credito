const clean = (v) => (v || '').trim()
// Aceita a URL do Supabase mesmo se vier com /rest/v1/ ou barra no final
const normUrl = (u) => clean(u).replace(/\/(rest|auth)\/v1\/?.*$/, '').replace(/\/+$/, '')

export const TMDB_TOKEN = clean(import.meta.env.VITE_TMDB_TOKEN)
export const SUPABASE_URL = normUrl(import.meta.env.VITE_SUPABASE_URL)
export const SUPABASE_ANON_KEY = clean(import.meta.env.VITE_SUPABASE_ANON_KEY)
export const isConfigured = Boolean(TMDB_TOKEN && SUPABASE_URL && SUPABASE_ANON_KEY)

// Contato do app (política de privacidade e "Fale conosco"). Deixe vazio até ter o e-mail.
export const CONTACT_EMAIL = 'contato@sublu.com.br'

// "Apoie o desenvolvimento" — DESLIGADO até o TMDB responder sobre doações (uso não comercial).
// Para ligar: enabled: true e preencher a chave Pix. Na versão da Play Store fica escondido de qualquer jeito.
export const SUPPORT = {
  enabled: import.meta.env.VITE_APOIE === '1', // ← trocar por true quando liberar
  pixKey: import.meta.env.VITE_APOIE_PIX || '', // ← chave Pix (ex.: contato@sublu.com.br, CPF/CNPJ ou aleatória)
  pixName: 'Sublu', // nome do recebedor (aparece no app do banco)
  pixCity: 'SAO PAULO', // cidade do recebedor
  suggested: [5, 10, 20], // valores sugeridos (R$)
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

// Chamada de testadores do teste fechado na Google Play (temporária): aviso discreto no Início para quem usa pelo navegador.
// Some no app instalado pela Play, no iPhone/iPad (lá não dá para entrar no teste) e depois do ×.
// Enquanto o aviso aparece, quem está sem conta não vê as boas-vindas com "Criar conta grátis" (um convite por vez).
// Para desligar (quando o app for para a produção): trocar enabled por false. As boas-vindas voltam sozinhas.
export const TESTER_CALL = {
  enabled: true,
  group: 'https://groups.google.com/g/testadores-poscredito',
  test: 'https://play.google.com/apps/testing/br.com.sublu.poscredito',
}
