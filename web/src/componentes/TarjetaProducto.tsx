import { Link } from 'react-router'
import { dinero, nombreColor } from '../lib/formato'
import type { Producto, Silueta } from '../lib/tipos'
import { Mockup } from './Mockup'

/** Impresiones de ejemplo para que el catálogo no muestre productos en blanco. */
const muestras: Record<Silueta, string[]> = {
  Camiseta: ['Barahona', 'Equipo 07', 'Corre conmigo'], Polo: ['Tu logo'], Taza: ['Primero café', 'Feliz cumple'],
  TazaAlta: ['Buenos días'], Gorra: ['El Sur'], Bolso: ['Hecho en el Sur'], Afiche: ['Gran apertura este sábado'],
  Banner: ['Todo al 2x1'], Sticker: ['Hecho a mano'], Tarjeta: ['Ana Pérez Repostería'],
}
const muestra = (p: Producto) => muestras[p.silueta][p.id % muestras[p.silueta].length]

/** Reparte los colores para que la rejilla no salga toda del mismo tono. */
const colorVitrina = (p: Producto) => p.colores[p.id % p.colores.length] ?? '#FFFFFF'

export function TarjetaProducto({ producto: p }: { producto: Producto }) {
  return (
    <Link to={`/producto/${p.id}`} className="group block">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-linea/70 dark:bg-hoja">
        {p.imagenUrl
          ? <img src={p.imagenUrl} alt="" loading="lazy" className="size-full object-cover" />
          : <Mockup silueta={p.silueta} color={colorVitrina(p)} texto={muestra(p)} className="size-full p-[12%] transition-transform duration-300 group-hover:-rotate-3" />}
        {p.stock === 0 && <span className="absolute top-3 left-3 rounded bg-marino px-2 py-0.5 text-sm font-semibold text-white">Agotado</span>}
      </div>
      <h3 className="mt-3 leading-tight group-hover:underline">{p.nombre}</h3>
      <p className="text-suave">Desde {dinero(p.precio + Math.min(...p.tecnicas.map((t) => t.precio), p.tecnicas.length ? Infinity : 0))}</p>
      {p.colores.length > 1 && (
        <span className="mt-2 flex gap-1" role="img" aria-label={`Colores: ${p.colores.map(nombreColor).join(', ')}`}>
          {p.colores.map((c) => <span key={c} className="size-3.5 rounded-full border border-tinta/30" style={{ background: c }} />)}
        </span>
      )}
    </Link>
  )
}

export const Rejilla = ({ productos }: { productos: Producto[] }) => (
  <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
    {productos.map((p) => <li key={p.id}><TarjetaProducto producto={p} /></li>)}
  </ul>
)
