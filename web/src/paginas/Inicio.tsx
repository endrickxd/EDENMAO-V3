import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Colores } from '../componentes/Colores'
import { Mockup } from '../componentes/Mockup'
import { Rejilla } from '../componentes/TarjetaProducto'
import { BotonEnlace } from '../componentes/ui'
import { consultas } from '../lib/datos'
import { siluetas, type Silueta } from '../lib/tipos'

const muestras: Silueta[] = ['Camiseta', 'Taza', 'Gorra', 'Bolso', 'Sticker']
const colores = ['#FFFFFF', '#17181C', '#2323D9', '#E4127B', '#C8102E']

const trabajos = [
  ['aventura-negra', 'Camiseta negra con collage de Aventura', 'Camiseta con collage'],
  ['taza', 'Taza alta naranja con silueta en negro', 'Taza alta en vinil'],
  ['caricaturas', 'Camiseta negra con nueve caricaturas a todo color', 'Camiseta a todo color'],
  ['afiche-rid', 'Afiche con el logo de RID Instalaciones', 'Afiche para RID Instalaciones'],
  ['polo', 'Polo blanco con ribetes azules y logo en el pecho', 'Polo de uniforme'],
  ['navidad', 'Camisetas navideñas rojas y verdes', 'Camisetas de Navidad'],
]

/** Las tres tintas del logo entran desfasadas y se alinean, como al registrar una impresión. */
function Prensa({ silueta, color, texto }: { silueta: Silueta; color: string; texto: string }) {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[34rem]">
      {[['#ffdd00', -90, -50], ['#e4127b', 90, 50]].map(([tinta, x, y]) => (
        <motion.div key={tinta} className="absolute inset-0 mix-blend-multiply dark:mix-blend-normal" aria-hidden
          initial={{ x: Number(x), y: Number(y), opacity: 0.95 }} animate={{ x: Number(x) * 0.13, y: Number(y) * 0.2 }}
          transition={{ duration: 1.1, ease: [0.2, 0.9, 0.25, 1], delay: 0.15 }}>
          <Mockup silueta={silueta} color={String(tinta)} className="size-full" />
        </motion.div>
      ))}
      <Mockup silueta={silueta} color={color} texto={texto} className="relative size-full" titulo={`${siluetas[silueta]} con el texto ${texto || 'vacío'}`} />
    </div>
  )
}

export function Inicio() {
  const { data: productos = [] } = useQuery(consultas.productos)
  const [texto, setTexto] = useState('Da vida a tus ideas')
  const [silueta, setSilueta] = useState<Silueta>('Camiseta')
  const [color, setColor] = useState('#FFFFFF')
  const elegido = productos.find((p) => p.silueta === silueta)

  return (
    <>
      <title>SurPrint: camisetas, tazas y afiches con tu diseño</title>
      <section className="contenedor grid items-center gap-8 py-8 md:grid-cols-2 md:py-14 lg:gap-16">
        <div className="md:order-2"><Prensa silueta={silueta} color={color} texto={texto} /></div>
        <div>
          <h1 className="text-[clamp(2.4rem,6vw,4.5rem)]">Escríbelo y míralo impreso</h1>
          <p className="mt-4 max-w-md text-lg text-suave">Prueba tu idea aquí mismo. Nosotros la imprimimos en Barahona, desde una sola pieza.</p>
          <div className="mt-7 grid max-w-md gap-5">
            <div>
              <label htmlFor="idea" className="mb-1.5 block font-semibold">Tu texto</label>
              <input id="idea" className="campo text-lg" maxLength={40} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Nombre, frase o marca" />
            </div>
            <fieldset>
              <legend className="mb-2 font-semibold">Producto</legend>
              <div className="flex flex-wrap gap-2">
                {muestras.map((s) => (
                  <label key={s} className="flex min-h-11 cursor-pointer items-center rounded-lg border-[1.5px] border-linea px-3.5 font-medium has-checked:border-accion has-checked:bg-accion has-checked:text-sobre-accion has-focus-visible:outline-3 has-focus-visible:outline-enlace">
                    <input type="radio" name="muestra" className="sr-only" checked={s === silueta} onChange={() => setSilueta(s)} />{siluetas[s]}
                  </label>
                ))}
              </div>
            </fieldset>
            <Colores colores={colores} valor={color} cambiar={setColor} nombre="color-portada" />
            <BotonEnlace to={elegido ? `/producto/${elegido.id}` : '/catalogo'} state={{ texto, color }} className="justify-self-start text-lg">
              Continuar con este diseño
            </BotonEnlace>
          </div>
        </div>
      </section>

      <section className="contenedor pt-10">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-3xl md:text-4xl">Elige qué imprimir</h2>
          <BotonEnlace to="/catalogo" variante="borde">Ver todo el catálogo</BotonEnlace>
        </div>
        <Rejilla productos={productos.slice(0, 12)} />
      </section>

      <section className="mt-20 bg-amarillo py-14 text-marino">
        <div className="contenedor">
          <h2 className="mb-7 text-3xl md:text-4xl">Salidos de nuestro taller</h2>
          <ul className="flex snap-x gap-4 overflow-x-auto pb-3" tabIndex={0} aria-label="Trabajos realizados">
            {trabajos.map(([archivo, alt, pie]) => (
              <li key={archivo} className="w-64 shrink-0 snap-start sm:w-72">
                <img src={`/trabajos/${archivo}.webp`} alt={alt} loading="lazy" className="aspect-[4/5] w-full rounded-lg bg-white object-cover" />
                <p className="mt-2 font-semibold">{pie}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="contenedor pt-20">
        <h2 className="mb-8 text-3xl md:text-4xl">Tú apruebas antes de imprimir</h2>
        <ol className="grid gap-8 md:grid-cols-3">
          {[
            ['Personaliza', 'Elige producto, color y técnica. Añade tu texto o sube tu arte.'],
            ['Aprueba el boceto', 'Lo ves en tu cuenta y pides los cambios que necesites.'],
            ['Sigue tu pedido', 'Miras cada etapa en línea y recibes la factura por WhatsApp.'],
          ].map(([titulo, detalle], i) => (
            <li key={titulo} className="border-t-4 pt-4" style={{ borderColor: ['#ffdd00', '#e4127b', 'var(--accion)'][i] }}>
              <h3 className="text-xl">{i + 1}. {titulo}</h3>
              <p className="mt-1.5 text-suave">{detalle}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
