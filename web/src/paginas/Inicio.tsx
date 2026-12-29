import { useQuery } from '@tanstack/react-query'
import { ImagePlus, MapPin, MessageCircle } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Carrusel } from '../componentes/Carrusel'
import { EnviarDiseno } from '../componentes/EnviarDiseno'
import { Ideas } from '../componentes/Ideas'
import { Mockup } from '../componentes/Mockup'
import { TarjetaResena } from '../componentes/Resenas'
import { Rejilla, RejillaCargando } from '../componentes/TarjetaProducto'
import { Boton, BotonEnlace, claseBoton, FalloDeCarga } from '../componentes/ui'
import { consultas } from '../lib/datos'
import type { Silueta } from '../lib/tipos'

const portadas: { categoria: string; silueta: Silueta; color: string; texto: string }[] = [
  { categoria: 'camiseta', silueta: 'Camiseta', color: '#E4127B', texto: 'Mis 15' },
  { categoria: 'taza', silueta: 'Taza', color: '#FFD400', texto: 'Primero café' },
  { categoria: 'gorra', silueta: 'Gorra', color: '#1F7A4D', texto: 'El Sur' },
  { categoria: 'afiche', silueta: 'Afiche', color: '#C8102E', texto: 'Gran apertura' },
  { categoria: 'tarjeta', silueta: 'Tarjeta', color: '#1B2A5C', texto: 'Tu negocio' },
]
const nombresPortada = ['Camisetas y polos', 'Tazas', 'Gorras y bolsos', 'Afiches y banners', 'Tarjetas y stickers']
const claves = [['camiseta', 'polo'], ['taza'], ['gorra'], ['afiche'], ['tarjeta']]

export function Inicio() {
  const { data: productos = [], isPending, error, refetch } = useQuery(consultas.productos)
  const { data: tienda } = useQuery(consultas.tienda)
  const { data: resenas = [] } = useQuery(consultas.resenasRecientes)
  const [enviando, setEnviando] = useState(false)

  const categoriaDe = (i: number) => productos.find((p) => claves[i].some((c) => p.nombre.toLowerCase().includes(c)))?.categoriaId

  return (
    <>
      <title>SurPrint: camisetas, tazas y afiches con tu diseño</title>
      <section id="bienvenida" className="contenedor grid items-center gap-9 pt-6 pb-16 md:grid-cols-2 md:gap-8 md:pb-20 lg:grid-cols-[1fr_40rem]">
        <div>
          <h1 className="text-[clamp(2.9rem,5.6vw,5rem)] leading-[1.04]">Bienvenidos a SurPrint</h1>
          <p className="mt-6 max-w-[33rem] text-xl text-suave md:text-[1.375rem] md:leading-normal">
            Somos el taller de Villa Jaragua que convierte tu diseño en camisetas, tazas, gorras y afiches. Tú traes la idea y nosotros la imprimimos.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <BotonEnlace to="/catalogo" id="ver-productos" className="min-h-15 px-8 text-xl">Ver productos</BotonEnlace>
            <Boton variante="suave" className="min-h-15 px-7 text-xl" onClick={() => setEnviando(true)}>Enviar mi diseño</Boton>
          </div>
        </div>
        <div className="relative h-[24rem] overflow-hidden rounded-[2rem] bg-cielo sm:h-[30rem] md:h-[min(43.75rem,calc(100dvh-8rem))] md:min-h-[32rem]">
          <motion.picture initial={{ y: 60 }} animate={{ y: 0 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-x-0 bottom-0 flex h-[96%] justify-center">
            <source media="(max-width: 767px)" srcSet="/bienvenida-movil.webp" />
            <img src="/bienvenida.webp" alt="Joven sonriendo con camisa de mezclilla y camiseta de rayas" width={731} height={1200} fetchPriority="high" className="h-full w-auto max-w-none object-contain object-bottom" />
          </motion.picture>
        </div>
      </section>

      <section className="contenedor pb-20">
        <h2 className="mb-8 text-4xl md:text-5xl">¿Qué quieres personalizar?</h2>
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-6 md:gap-6">
          {portadas.map((p, i) => (
            <li key={p.categoria} className={i < 2 ? 'max-md:first:col-span-2 md:col-span-3' : i === 2 ? 'md:col-span-2' : 'md:col-span-2'}>
              <Link to={`/catalogo${categoriaDe(i) ? `?categoria=${categoriaDe(i)}` : ''}`} className={`group relative flex h-full overflow-hidden rounded-3xl bg-hoja transition-colors hover:bg-cielo ${i < 2 ? 'min-h-52 items-end md:min-h-72' : 'min-h-52 items-end md:min-h-64'}`}>
                <Mockup silueta={p.silueta} color={p.color} texto={p.texto} className={`absolute transition-transform duration-500 ease-out group-hover:scale-106 group-hover:-rotate-3 ${i === 0 ? 'top-0 right-0 h-full md:right-4 md:h-[108%]' : i === 1 ? 'top-0 right-0 left-0 mx-auto h-[70%] md:right-6 md:left-auto md:h-[108%]' : 'top-0 right-0 left-0 mx-auto h-[66%] md:h-[74%]'}`} />
                <span className={`relative p-5 text-xl font-bold md:p-7 ${i === 0 ? 'max-md:max-w-36' : ''} ${i < 2 ? 'md:max-w-[12rem] md:text-3xl md:leading-tight' : 'md:text-2xl'}`}>{nombresPortada[i]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <Carrusel />

      <section className="contenedor py-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-4xl md:text-5xl">Elige tu producto</h2>
          <BotonEnlace to="/catalogo" variante="borde">{productos.length ? `Ver los ${productos.length} productos` : 'Ver el catálogo'}</BotonEnlace>
        </div>
        {isPending ? <RejillaCargando cantidad={8} /> : error ? <FalloDeCarga error={error} reintentar={refetch} /> : <Rejilla productos={productos.slice(0, 8)} />}
      </section>

      <Ideas />

      <section id="como-funciona" className="contenedor grid gap-12 py-20 lg:grid-cols-[1fr_1.35fr] lg:gap-20">
        <div>
          <h2 className="text-4xl md:text-5xl">Trae tu diseño, nosotros lo imprimimos</h2>
          <p className="mt-4 max-w-md text-lg text-suave">Sirve una foto, un logo o una captura. Si hay que ajustarlo, el taller te avisa antes de empezar.</p>
          <Boton className="mt-7 text-lg" onClick={() => setEnviando(true)}><ImagePlus className="size-5" aria-hidden />Enviar mi diseño</Boton>
        </div>
        <ol className="grid">
          {[
            ['Envía tu diseño', 'Súbelo desde la web y elige el producto, el color y la medida, o mándalo por WhatsApp.'],
            ['Aprueba el boceto', 'Te mostramos cómo quedará. Pide los cambios que necesites.'],
            ['Lo imprimimos', 'Producimos tu pedido solo cuando dices que sí.'],
            ['Recíbelo', 'Sigue cada etapa en tu cuenta y recibe la factura por WhatsApp.'],
          ].map(([titulo, detalle], i) => (
            <li key={titulo} className="relative flex gap-5 pb-9 last:pb-0 not-last:before:absolute not-last:before:top-12 not-last:before:bottom-0 not-last:before:left-6 not-last:before:w-0.5 not-last:before:-translate-x-1/2 not-last:before:bg-linea">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accion text-xl font-extrabold text-sobre-accion" aria-hidden>{i + 1}</span>
              <div className="pt-1.5"><h3 className="text-2xl">{titulo}</h3><p className="mt-1 text-lg text-suave">{detalle}</p></div>
            </li>
          ))}
        </ol>
      </section>

      {resenas.length > 0 && (
        <section className="contenedor pb-20">
          <h2 className="mb-8 text-4xl md:text-5xl">Lo que dicen los clientes</h2>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {resenas.slice(0, 6).map((r) => <li key={r.id}><TarjetaResena resena={r} conProducto /></li>)}
          </ul>
        </section>
      )}

      <section id="ubicacion" className="contenedor pb-20">
        <div className="grid overflow-hidden rounded-[2rem] bg-hoja lg:grid-cols-[1fr_1.5fr]">
          <div className="flex flex-col items-start justify-center gap-5 p-7 sm:p-10 lg:p-14">
            <h2 className="text-4xl md:text-5xl">Dónde estamos</h2>
            <p className="text-lg text-suave">Estamos en {tienda?.ciudad ?? 'Villa Jaragua'}. Escríbenos antes de venir y te esperamos.</p>
            {tienda && (
              <div className="flex flex-wrap gap-3">
                <a href={tienda.mapaUrl} target="_blank" rel="noreferrer" className={claseBoton()}><MapPin className="size-5" aria-hidden />Cómo llegar</a>
                <a href={tienda.enlaceWhatsapp} target="_blank" rel="noreferrer" className={claseBoton('whatsapp')}><MessageCircle className="size-5" aria-hidden />WhatsApp</a>
              </div>
            )}
          </div>
          <iframe title="Mapa con la ubicación de SurPrint en Villa Jaragua" loading="lazy" referrerPolicy="no-referrer" className="h-80 w-full border-0 lg:h-[28rem]"
            src="https://www.google.com/maps?q=18.50166505,-71.48854765&z=16&hl=es&output=embed" />
        </div>
      </section>

      <EnviarDiseno abierto={enviando} cerrar={() => setEnviando(false)} />
    </>
  )
}
