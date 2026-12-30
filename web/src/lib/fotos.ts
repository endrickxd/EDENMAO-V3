import type { Silueta } from './tipos'

type Area = [number, number, number, number]
export interface Foto { archivo: string; areas: Area[]; fija?: boolean }

const catalogo = {
  camiseta: { archivo: 'camiseta', areas: [[310, 270, 380, 360]] },
  deportiva: { archivo: 'deportiva', areas: [[330, 230, 350, 360]] },
  infantil: { archivo: 'infantil', areas: [[345, 330, 320, 340]] },
  polo: { archivo: 'polo', areas: [[565, 350, 150, 120]] },
  taza: { archivo: 'taza', areas: [[420, 250, 400, 440]] },
  tazaAlta: { archivo: 'tazaalta', areas: [[205, 210, 400, 520]] },
  magica: { archivo: 'magica', areas: [[130, 350, 420, 440]], fija: true },
  gorra: { archivo: 'gorra', areas: [[330, 380, 340, 210]] },
  bolso: { archivo: 'bolso', areas: [[285, 400, 420, 400]] },
  afiche: { archivo: 'afiche', areas: [[305, 235, 382, 560]] },
  banner: { archivo: 'banner', areas: [[195, 385, 620, 310]] },
  sticker: { archivo: 'sticker', areas: [[295, 360, 394, 282]] },
  tarjeta: { archivo: 'tarjeta', areas: [[255, 140, 490, 240], [255, 630, 490, 240]] },
} satisfies Record<string, Foto>

const porSilueta: Record<Silueta, Foto> = {
  Camiseta: catalogo.camiseta, Polo: catalogo.polo, Taza: catalogo.taza, TazaAlta: catalogo.tazaAlta, Gorra: catalogo.gorra,
  Bolso: catalogo.bolso, Afiche: catalogo.afiche, Banner: catalogo.banner, Sticker: catalogo.sticker, Tarjeta: catalogo.tarjeta,
}

export function fotoDe(silueta: Silueta, nombre = ''): Foto {
  if (silueta === 'Camiseta' && /deportiv/i.test(nombre)) return catalogo.deportiva
  if (silueta === 'Camiseta' && /infantil|niñ/i.test(nombre)) return catalogo.infantil
  if (silueta === 'Taza' && /m[aá]gica/i.test(nombre)) return catalogo.magica
  return porSilueta[silueta]
}
