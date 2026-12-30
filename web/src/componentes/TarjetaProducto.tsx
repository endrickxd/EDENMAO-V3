import { Eye } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link } from 'react-router'
import { dinero, nombreColor } from '../lib/formato'
import type { Producto, Silueta } from '../lib/tipos'
import { Colores } from './Colores'
import { Estrellas } from './Estrellas'
import { FotoProducto } from './FotoProducto'
import { BotonEnlace, Dialogo } from './ui'

const muestras: Record<Silueta, string[]> = {
  Camiseta: ['Jaragua', 'Equipo 07', 'Corre conmigo'], Polo: ['Tu logo'], Taza: ['Primero café', 'Feliz cumple'],
  TazaAlta: ['Buenos días'], Gorra: ['El Sur'], Bolso: ['Hecho en el Sur'], Afiche: ['Gran apertura este sábado'],
  Banner: ['Todo al 2x1'], Sticker: ['Hecho a mano'], Tarjeta: ['Ana Pérez Repostería'],
}
export const muestra = (p: Producto) => muestras[p.silueta][p.id % muestras[p.silueta].length]
export const colorVitrina = (p: Producto) => p.colores[p.id % p.colores.length] ?? '#FFFFFF'
export const precioDesde = (p: Producto) => p.precio + (p.tecnicas.length ? Math.min(...p.tecnicas.map((t) => t.precio)) : 0)

function TarjetaProducto({ producto: p, ver }: { producto: Producto; ver: () => void }) {
  return (
    <article className="group relative">
      <div className="relative">
        <div className="relative aspect-square overflow-hidden rounded-3xl bg-cielo">
          {p.imagenUrl
            ? <img src={p.imagenUrl} alt="" loading="lazy" className="size-full object-cover" />
            : <FotoProducto silueta={p.silueta} nombre={p.nombre} color={colorVitrina(p)} texto={muestra(p)} className="size-full transition-transform duration-500 ease-out group-hover:scale-105" />}
          {p.stock === 0 && <span className="absolute top-3 left-3 rounded-lg bg-marino px-2.5 py-1 text-sm font-semibold text-white">Agotado</span>}
        </div>
        <button type="button" onClick={ver} aria-label={`Vista rápida de ${p.nombre}`}
          className="absolute right-2 bottom-2 z-10 grid sm:right-3 sm:bottom-3 size-11 place-items-center rounded-full bg-papel text-tinta transition-colors hover:bg-accion hover:text-sobre-accion">
          <Eye className="size-5" />
        </button>
      </div>
      <h3 className="mt-4 text-lg leading-tight"><Link to={`/producto/${p.id}`} className="group-hover:text-enlace after:absolute after:inset-0 after:rounded-3xl">{p.nombre}</Link></h3>
      <p className="mt-1">Desde <strong>{dinero(precioDesde(p))}</strong></p>
      {p.calificacion !== null && <p className="mt-1 flex items-center gap-1.5 text-sm text-suave"><Estrellas valor={p.calificacion} />({p.cantidadResenas})</p>}
      {p.colores.length > 1 && (
        <span className="mt-2.5 flex gap-1.5" role="img" aria-label={`Colores: ${p.colores.map(nombreColor).join(', ')}`}>
          {p.colores.map((c) => <span key={c} className="size-4 rounded-full border border-tinta/25" style={{ background: c }} />)}
        </span>
      )}
    </article>
  )
}

function VistaRapida({ producto: p }: { producto: Producto }) {
  const [color, setColor] = useState(colorVitrina(p))
  return (
    <div className="grid gap-6 md:grid-cols-2 md:gap-8">
      <FotoProducto grande silueta={p.silueta} nombre={p.nombre} color={color} texto={muestra(p)} className="mx-auto aspect-square w-full rounded-3xl max-md:max-w-72" titulo={`${p.nombre} en ${nombreColor(color)}`} />
      <div className="grid content-start gap-5">
        <div>
          <p className="text-2xl font-extrabold">Desde {dinero(precioDesde(p))}</p>
          {p.calificacion !== null && <p className="mt-1.5 flex items-center gap-2 text-suave"><Estrellas valor={p.calificacion} />{p.cantidadResenas} {p.cantidadResenas === 1 ? 'reseña' : 'reseñas'}</p>}
          <p className="mt-3 text-lg text-suave">{p.descripcion}</p>
        </div>
        <Colores colores={p.colores} valor={color} cambiar={setColor} nombre="color-rapido" />
        {p.medidas.length > 0 && <p><strong>Medidas:</strong> {p.medidas.join(', ')}</p>}
        {p.tecnicas.length > 0 && <p><strong>Técnicas:</strong> {p.tecnicas.map((t) => t.nombre).join(', ')}</p>}
        <BotonEnlace to={`/producto/${p.id}`} state={{ color: color.toUpperCase() }} className="text-lg">Personalizar</BotonEnlace>
      </div>
    </div>
  )
}

export const RejillaCargando = ({ cantidad }: { cantidad: number }) => (
  <ul role="status" aria-label="Cargando productos" className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
    {Array.from({ length: cantidad }, (_, i) => (
      <li key={i} aria-hidden className="animate-pulse">
        <span className="block aspect-square rounded-3xl bg-cielo" />
        <span className="mt-4 block h-5 w-3/4 rounded bg-linea" />
        <span className="mt-2 block h-4 w-1/2 rounded bg-linea" />
        <span className="mt-2.5 block h-4 w-2/3 rounded bg-linea" />
      </li>
    ))}
  </ul>
)

export function Rejilla({ productos }: { productos: Producto[] }) {
  const [vista, setVista] = useState<Producto | null>(null)
  return (
    <>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
        {productos.map((p, i) => (
          <motion.li key={p.id} initial={{ opacity: 0, y: 36, scale: 0.96 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.6, delay: (i % 4) * 0.08, ease: [0.16, 1, 0.3, 1] }}>
            <TarjetaProducto producto={p} ver={() => setVista(p)} />
          </motion.li>
        ))}
      </ul>
      <Dialogo abierto={vista !== null} cerrar={() => setVista(null)} titulo={vista?.nombre ?? ''} ancho="w-[min(56rem,calc(100%-1.5rem))]">
        {vista && <VistaRapida producto={vista} />}
      </Dialogo>
    </>
  )
}
