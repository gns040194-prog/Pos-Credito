// Pix "copia e cola" (BR Code estático do Banco Central), gerado no próprio aparelho.
const f = (id, v) => `${id}${String(v.length).padStart(2, '0')}${v}`
const clean = (s, max) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 .\-]/g, '').trim().slice(0, max)

function crc16(s) {
  let crc = 0xffff
  for (let i = 0; i < s.length; i++) {
    crc ^= s.charCodeAt(i) << 8
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

/** key: chave Pix; name/city: do recebedor; amount: opcional (ex.: 10) */
export function pixPayload({ key, name, city, amount, txid = '***' }) {
  const acc = f('00', 'br.gov.bcb.pix') + f('01', key)
  let p = f('00', '01') + f('26', acc) + f('52', '0000') + f('53', '986')
  if (amount) p += f('54', Number(amount).toFixed(2))
  p += f('58', 'BR') + f('59', clean(name, 25)) + f('60', clean(city, 15)) + f('62', f('05', txid))
  p += '6304'
  return p + crc16(p)
}
export { crc16 }
