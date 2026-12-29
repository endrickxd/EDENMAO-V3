const moneda = new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
export const dinero = (n: number) =>
  `RD$ ${Number.isInteger(n) ? moneda.format(n) : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const dia = new Intl.DateTimeFormat('es-DO', { day: 'numeric', month: 'long', year: 'numeric' })
const hora = new Intl.DateTimeFormat('es-DO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
export const fecha = (iso: string) => dia.format(new Date(iso))
export const fechaHora = (iso: string) => hora.format(new Date(iso))

const nombres: Record<string, string> = {
  '#FFFFFF': 'Blanco', '#17181C': 'Negro', '#2323D9': 'Azul', '#E4127B': 'Magenta', '#FFD400': 'Amarillo',
  '#C8102E': 'Rojo', '#1F7A4D': 'Verde', '#6EC1E4': 'Celeste', '#1B2A5C': 'Azul marino', '#F26A3D': 'Naranja',
  '#F1E9D8': 'Crudo',
}
export const nombreColor = (hex: string) => nombres[hex.toUpperCase()] ?? hex

/** Indica si sobre este color se lee mejor una tinta oscura. */
export function esClaro(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  return r * 0.299 + g * 0.587 + b * 0.114 > 150
}

/** Reparte el texto en renglones y calcula el tamaño de letra que llena el área de impresión. */
export function ajustarTexto(texto: string, ancho: number, alto: number) {
  const palabras = texto.trim().split(/\s+/).filter(Boolean)
  if (palabras.length === 0) return { renglones: [], cuerpo: 0 }
  let mejor = { renglones: [palabras.join(' ')], cuerpo: 0 }
  for (let n = 1; n <= Math.min(4, palabras.length); n++) {
    const limite = Math.max(Math.ceil(palabras.join(' ').length / n), ...palabras.map((p) => p.length))
    const renglones: string[] = []
    for (const p of palabras) {
      const ultimo = renglones.at(-1)
      if (ultimo !== undefined && `${ultimo} ${p}`.length <= limite) renglones[renglones.length - 1] = `${ultimo} ${p}`
      else renglones.push(p)
    }
    const largo = Math.max(...renglones.map((r) => r.length))
    const cuerpo = Math.min(ancho / (largo * 0.68), alto / (renglones.length * 1.02))
    if (cuerpo > mejor.cuerpo) mejor = { renglones, cuerpo }
  }
  return mejor
}
