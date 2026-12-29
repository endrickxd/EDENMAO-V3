import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { consultas } from '../lib/datos'
import { nombreColor } from '../lib/formato'
import { siluetas, type Silueta } from '../lib/tipos'
import { FotoProducto } from './FotoProducto'
import { Boton } from './ui'

const opciones: Silueta[] = ['Camiseta', 'Taza', 'Gorra', 'Bolso', 'Sticker']

export function Ideas() {
  const { data: productos = [], isPending } = useQuery(consultas.productos)
  const navegar = useNavigate()
  const [texto, setTexto] = useState('Los Primos 2027')
  const [silueta, setSilueta] = useState<Silueta>('Camiseta')
  const [elegido, setElegido] = useState('#FFFFFF')
  const producto = productos.find((p) => p.silueta === silueta)
  const colores = producto?.colores ?? ['#FFFFFF']
  const color = colores.includes(elegido) ? elegido : colores[0]
  const continuar = () => navegar(producto ? `/producto/${producto.id}` : '/catalogo', { state: { texto, color: color.toUpperCase() } })

  return (
    <section id="ideas" className="contenedor">
      <div className="grid items-center gap-8 overflow-hidden rounded-[2rem] bg-azul p-6 text-white sm:p-10 md:grid-cols-2 lg:gap-16 lg:p-16">
        <motion.div key={silueta} initial={{ rotate: -7, scale: 0.92 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }} className="mx-auto w-full max-w-md md:order-2">
          <FotoProducto grande silueta={silueta} nombre={producto?.nombre} color={color} texto={texto} className="aspect-square w-full rounded-3xl" titulo={`${siluetas[silueta]} con el texto ${texto || 'vacío'}`} />
        </motion.div>
        <div>
          <h2 className="text-4xl md:text-5xl">Da vida a tus ideas</h2>
          <p className="mt-3 max-w-md text-lg">¿Aún no tienes un diseño? Escribe un nombre o una frase y mira cómo queda.</p>
          <div className="mt-7 grid max-w-md gap-6">
            <div>
              <label htmlFor="idea" className="mb-1.5 block font-semibold">Tu texto</label>
              <input id="idea" className="min-h-13 w-full rounded-xl bg-white px-4 text-lg text-[#15181f] outline-offset-3 placeholder:text-[#4a5160] focus-visible:outline-white" maxLength={40} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Nombre, frase o marca" />
            </div>
            <fieldset>
              <legend className="mb-2 font-semibold">Producto</legend>
              <div className="flex flex-wrap gap-2">
                {opciones.map((s) => (
                  <label key={s} className="flex min-h-11 cursor-pointer items-center rounded-xl border-[1.5px] border-white/60 px-3.5 font-semibold hover:border-white has-checked:border-white has-checked:bg-white has-checked:text-azul has-focus-visible:outline-3 has-focus-visible:outline-white">
                    <input type="radio" name="idea-producto" className="sr-only" checked={s === silueta} onChange={() => setSilueta(s)} />{siluetas[s]}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-2 font-semibold">Color: <span className="font-normal">{nombreColor(color)}</span></legend>
              <div className="flex flex-wrap gap-1">
                {colores.map((c) => (
                  <label key={c} className="grid size-11 cursor-pointer place-items-center rounded-full border-2 border-transparent has-checked:border-white has-focus-visible:outline-3 has-focus-visible:outline-white">
                    <input type="radio" name="idea-color" checked={c === color} onChange={() => setElegido(c)} className="sr-only" aria-label={nombreColor(c)} />
                    <span className="size-8 rounded-full border border-white/70" style={{ background: c }} />
                  </label>
                ))}
              </div>
            </fieldset>
            <Boton cargando={isPending} onClick={continuar} className="justify-self-start bg-white! text-lg text-azul! hover:bg-[#dfe8ff]!">Continuar con este diseño</Boton>
          </div>
        </div>
      </div>
    </section>
  )
}
