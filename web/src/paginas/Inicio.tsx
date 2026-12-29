import { useQuery } from '@tanstack/react-query'
import { Clock, ImagePlus, MapPin, MessageCircle } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Carrusel } from '../componentes/Carrusel'
import { EnviarDiseno } from '../componentes/EnviarDiseno'
import { Ideas } from '../componentes/Ideas'
import { FotoProducto } from '../componentes/FotoProducto'
import { Aparece, Palabras } from '../componentes/Movimiento'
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
          <h1 className="text-[clamp(2.9rem,5.6vw,5rem)] leading-[1.04]"><Palabras texto="Bienvenidos a SurPrint" /></h1>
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
            <motion.li key={p.categoria} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.7, delay: (i < 2 ? i : i - 2) * 0.1, ease: [0.16, 1, 0.3, 1] }}
              className={i < 2 ? 'max-md:first:col-span-2 md:col-span-3' : 'md:col-span-2'}>
              <Link to={`/catalogo${categoriaDe(i) ? `?categoria=${categoriaDe(i)}` : ''}`} className={`group flex h-full overflow-hidden rounded-3xl bg-hoja transition-colors hover:bg-cielo ${i === 0 ? 'flex-row-reverse' : i === 1 ? 'max-md:flex-col md:flex-row-reverse' : 'flex-col'}`}>
                <div className={`overflow-hidden ${i === 0 ? 'w-3/5' : i === 1 ? 'md:w-3/5' : ''}`}>
                  <FotoProducto silueta={p.silueta} color={p.color} texto={p.texto} className="aspect-square w-full transition-transform duration-700 ease-out group-hover:scale-106" />
                </div>
                <span className={`flex-1 self-end p-4 text-lg leading-tight font-bold sm:text-xl md:p-7 ${i < 2 ? 'max-md:self-auto md:text-3xl' : 'self-start! md:text-2xl'} ${i === 0 ? 'max-md:self-end!' : ''}`}>{nombresPortada[i]}</span>
              </Link>
            </motion.li>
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

      <Aparece><Ideas /></Aparece>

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
            <motion.li key={titulo} initial="fuera" whileInView="dentro" viewport={{ once: true, amount: 0.6 }} className="relative flex gap-5 pb-9 last:pb-0">
              {i < 3 && <motion.span aria-hidden variants={{ fuera: { scaleY: 0 }, dentro: { scaleY: 1 } }} transition={{ duration: 0.6, delay: 0.25 }} className="absolute top-12 bottom-0 left-[1.4375rem] w-0.5 origin-top bg-accion" />}
              <motion.span variants={{ fuera: { scale: 0.3, opacity: 0 }, dentro: { scale: 1, opacity: 1 } }} transition={{ type: 'spring', stiffness: 300, damping: 16 }} className="grid size-12 shrink-0 place-items-center rounded-full bg-accion text-xl font-extrabold text-sobre-accion" aria-hidden>{i + 1}</motion.span>
              <div className="pt-1.5"><h3 className="text-2xl">{titulo}</h3><p className="mt-1 text-lg text-suave">{detalle}</p></div>
            </motion.li>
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
        <Aparece className="grid overflow-hidden rounded-[2rem] bg-hoja lg:grid-cols-[1fr_1.5fr]">
          <div className="flex flex-col items-start justify-center gap-5 p-7 sm:p-10 lg:p-14">
            <h2 className="text-4xl md:text-5xl">Dónde estamos</h2>
            {tienda && (
              <div className="grid gap-3 text-lg">
                <address className="flex gap-3 not-italic"><MapPin className="mt-0.5 size-6 shrink-0 text-enlace" aria-hidden /><span><strong>{tienda.direccion}</strong><br />Bahoruco, República Dominicana</span></address>
                {tienda.horario && <p className="flex gap-3"><Clock className="mt-0.5 size-6 shrink-0 text-enlace" aria-hidden /><span><strong>{tienda.horario}</strong><br /><span className="text-suave">Escríbenos antes de venir y te esperamos.</span></span></p>}
              </div>
            )}
            {tienda && (
              <div className="flex flex-wrap gap-3">
                <a href={tienda.mapaUrl} target="_blank" rel="noreferrer" className={claseBoton()}><MapPin className="size-5" aria-hidden />Cómo llegar</a>
                <a href={tienda.enlaceWhatsapp} target="_blank" rel="noreferrer" className={claseBoton('whatsapp')}><MessageCircle className="size-5" aria-hidden />WhatsApp</a>
              </div>
            )}
          </div>
          {tienda && <iframe title="Mapa con la ubicación de SurPrint en Villa Jaragua" loading="lazy" referrerPolicy="no-referrer" className="h-80 w-full border-0 lg:h-[28rem]"
            src={`https://www.google.com/maps?q=${tienda.coordenadas}&z=17&hl=es&output=embed`} />}
        </Aparece>
      </section>

      <EnviarDiseno abierto={enviando} cerrar={() => setEnviando(false)} />
    </>
  )
}
