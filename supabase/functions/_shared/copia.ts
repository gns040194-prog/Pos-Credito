// Plano B das fontes de fora (27/12/2026): quando o Ingresso.com ou a Dublagem Wiki caem, o app continua com a última resposta boa.
// Funções puras (a rede e o banco entram por fora) para poder testar. Usado pelas funções "cinemas" e "dublagem".
//   comCopia(chave, buscar) -> { v, copia }   copia = null (resposta nova) ou a hora da cópia usada
// Regras: resposta boa é guardada no banco (no máximo 1 vez por hora por chave); se a fonte falha, avisa o admin
// (no máximo 1 vez a cada 30 min) e usa a cópia, se ela for recente o bastante. Depois de uma falha, por 2 min,
// usa a cópia direto (sem esperar a fonte de novo); sem cópia, tenta a fonte normalmente.

export type Copia = { dados: unknown; em: string }
type Opcoes = {
  ler: (chave: string) => Promise<Copia | null>
  gravar: (chave: string, dados: unknown) => Promise<unknown>
  avisar: (erro: unknown) => Promise<unknown>
  validadeMs: number
  depois?: (p: Promise<unknown>) => void
  agora?: () => number
  pausaGravarMs?: number
  pausaAvisoMs?: number
  pausaFonteMs?: number
}

/** Deixa o trabalho terminar depois da resposta (no Supabase) sem nunca derrubar a função */
export function emSegundoPlano(p: Promise<unknown>) {
  const seguro = p.catch(() => {})
  try { (globalThis as any).EdgeRuntime?.waitUntil?.(seguro) } catch { /* ignora */ }
}

export function criarCopia({ ler, gravar, avisar, validadeMs, depois = emSegundoPlano, agora = () => Date.now(), pausaGravarMs = 3600e3, pausaAvisoMs = 30 * 60e3, pausaFonteMs = 2 * 60e3 }: Opcoes) {
  const gravado = new Map<string, number>()
  let avisadoEm = -Infinity
  let foraAte = -Infinity
  const copiaBoa = async (chave: string, t: number) => {
    let c: Copia | null = null
    try { c = await ler(chave) } catch { return null } // banco fora ou tabela ainda não criada: segue sem cópia
    const em = c ? Date.parse(c.em) : NaN
    return c && c.dados != null && !Number.isNaN(em) && t - em <= validadeMs ? c : null
  }
  return async function comCopia<T>(chave: string, buscar: () => Promise<T>): Promise<{ v: T; copia: string | null }> {
    const t = agora()
    if (t < foraAte) {
      const c = await copiaBoa(chave, t)
      if (c) return { v: c.dados as T, copia: c.em }
    }
    try {
      const v = await buscar()
      if (v != null && t - (gravado.get(chave) ?? -Infinity) >= pausaGravarMs) {
        if (gravado.size >= 5000) gravado.clear() // nunca cresce sem fim
        gravado.set(chave, t)
        depois(gravar(chave, v))
      }
      return { v, copia: null }
    } catch (e) {
      foraAte = t + pausaFonteMs
      if (t - avisadoEm >= pausaAvisoMs) { avisadoEm = t; depois(avisar(e)) }
      const c = await copiaBoa(chave, t)
      if (c) return { v: c.dados as T, copia: c.em }
      throw e
    }
  }
}

type Rede = (url: string, init?: RequestInit) => Promise<Response>
/**
 * Banco e aviso pelo endereço do Supabase. A cópia é lida e gravada com a chave do servidor (service role, só no servidor);
 * o aviso usa a mesma função do app (report_error), que manda "Erro no app" para o admin uma vez por dia por mensagem.
 */
export function bancoDaCopia({ url, servidor, anon, fonte, nome, rede = fetch }: { url: string; servidor: string; anon: string; fonte: 'ingresso' | 'dublagem'; nome: string; rede?: Rede }) {
  const h = (k: string) => ({ apikey: k, Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' })
  const tempo = () => AbortSignal.timeout(3000)
  return {
    async ler(chave: string): Promise<Copia | null> {
      const r = await rede(`${url}/rest/v1/copia_fontes?fonte=eq.${fonte}&chave=eq.${encodeURIComponent(chave)}&select=dados,em`, { headers: h(servidor), signal: tempo() })
      if (!r.ok) return null
      const rows = await r.json()
      return rows?.[0] ?? null
    },
    gravar: (chave: string, dados: unknown) =>
      rede(`${url}/rest/v1/rpc/guardar_copia`, { method: 'POST', headers: h(servidor), body: JSON.stringify({ p_fonte: fonte, p_chave: chave, p_dados: dados }), signal: tempo() }),
    avisar: (erro: unknown) =>
      rede(`${url}/rest/v1/rpc/report_error`, {
        method: 'POST', headers: h(anon), signal: tempo(),
        body: JSON.stringify({ p_message: `Fonte fora do ar: ${nome}`, p_stack: String((erro as Error)?.message || erro).slice(0, 300), p_path: `função ${fonte === 'ingresso' ? 'cinemas' : 'dublagem'}`, p_version: 'servidor', p_device: 'servidor' }),
      }),
  }
}
