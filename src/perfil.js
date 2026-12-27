// Foto do perfil: reduzida no próprio aparelho e guardada numa pasta só da pessoa no Supabase (Storage "avatares").
// Só a bolha e quem assiste junto conseguem abrir (regra do banco). O endereço da foto fica só na memória, nunca no aparelho.
import { useEffect, useReducer } from 'react'
import { supabase } from './supabase'
import { myId } from './store'

const BUCKET = 'avatares'
const LADO = 256 // a foto vira um quadrado de 256 x 256 (bem leve, uns 15 KB)
const urls = new Map() // id da pessoa → { key, url }
const pend = new Map()
const subs = new Set()
let timer = null

export const fotoKey = (avatar) => (typeof avatar === 'string' && avatar.startsWith('foto:') ? avatar.slice(5) : null)

async function buscar() {
  const lista = [...pend]
  pend.clear()
  try {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls(lista.map(([u, k]) => `${u}/${k}`), 86400)
    ;(data || []).forEach((d, i) => { if (d?.signedUrl) urls.set(lista[i][0], { key: lista[i][1], url: d.signedUrl }) })
  } catch { /* sem internet: fica a letra do apelido */ }
  subs.forEach((f) => f())
}
function pedir(id, key) {
  if (urls.get(id)?.key === key || pend.has(id)) return
  pend.set(id, key)
  clearTimeout(timer)
  timer = setTimeout(buscar, 40) // junta os pedidos da tela em uma busca só
}

/** Endereço da foto da pessoa (ou null enquanto carrega / se não tiver foto) */
export function useFoto(id, avatar) {
  const key = fotoKey(avatar)
  const [, force] = useReducer((x) => x + 1, 0)
  useEffect(() => {
    if (!key || !id) return
    subs.add(force)
    pedir(id, key)
    return () => { subs.delete(force) }
  }, [id, key])
  const c = urls.get(id)
  return key && c?.key === key ? c.url : null
}

/** Recorta o meio da foto em quadrado e reduz para 256 x 256 (webp, ou jpeg se o aparelho não fizer webp) */
export async function reduzirFoto(file) {
  if (!file || !/^image\//.test(file.type)) throw new Error('tipo')
  const bmp = await createImageBitmap(file)
  const s = Math.min(bmp.width, bmp.height)
  const c = document.createElement('canvas')
  c.width = c.height = LADO
  c.getContext('2d').drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, LADO, LADO)
  bmp.close?.()
  const blob = (b) => new Promise((r) => c.toBlob(r, b, 0.82))
  let out = await blob('image/webp')
  if (!out || out.type !== 'image/webp') out = await blob('image/jpeg')
  if (!out) throw new Error('foto')
  return out
}

/** Envia a foto já reduzida e devolve o valor para salvar no perfil ('foto:<número>') */
export async function enviarFoto(blob) {
  const uid = myId()
  const key = String(Date.now())
  const { error } = await supabase.storage.from(BUCKET).upload(`${uid}/${key}`, blob, { contentType: blob.type, upsert: false })
  if (error) throw error
  urls.set(uid, { key, url: URL.createObjectURL(blob) })
  return `foto:${key}`
}

/** Apaga as fotos antigas da pessoa (todas, ou todas menos a atual) */
export async function apagarFotos(exceto = null) {
  const uid = myId()
  if (!uid) return
  const { data, error } = await supabase.storage.from(BUCKET).list(uid, { limit: 100 })
  if (error) throw error
  const velhas = (data || []).map((f) => f.name).filter((n) => n !== exceto).map((n) => `${uid}/${n}`)
  if (velhas.length) { const r = await supabase.storage.from(BUCKET).remove(velhas); if (r.error) throw r.error }
}
