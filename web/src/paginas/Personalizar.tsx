import { useQuery } from '@tanstack/react-query'
import { ImagePlus, Minus, Plus, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Colores } from '../componentes/Colores'
import { Estrellas } from '../componentes/Estrellas'
import { DialogoAcceso } from '../componentes/FormularioAcceso'
import { FotoProducto } from '../componentes/FotoProducto'
import { volarAlCarrito } from '../componentes/Movimiento'
import { Resenas } from '../componentes/Resenas'
import { Rejilla } from '../componentes/TarjetaProducto'
import { Aviso, Boton, BotonEnlace, Cargando, FalloDeCarga } from '../componentes/ui'
import { avisar, subirImagen } from '../lib/api'
import { carrito } from '../lib/carrito'
import { consultas, useSesion } from '../lib/datos'
import { dinero } from '../lib/formato'
import type { Producto } from '../lib/tipos'

export function Personalizar() {
  const { id } = useParams()
  const { data, isPending, error, refetch } = useQuery(consultas.productos)
  if (isPending) return <Cargando />
  if (error) return <FalloDeCarga error={error} reintentar={refetch} />
  const producto = data.find((p) => p.id === Number(id))
  if (!producto) return <Aviso titulo="Ese producto ya no está en el catálogo" accion={<BotonEnlace to="/catalogo">Ver el catálogo</BotonEnlace>} />
  const otros = data.filter((p) => p.id !== producto.id && p.categoriaId === producto.categoriaId)
  return (
    <div className="contenedor py-8">
      <title>{`${producto.nombre} | SurPrint`}</title>
      <Editor key={producto.id} producto={producto} />
      <Resenas productoId={producto.id} producto={producto.nombre} />
      {otros.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-6 text-2xl">Más en {producto.categoria.toLowerCase()}</h2>
          <Rejilla productos={otros.slice(0, 4)} />
        </section>
      )}
    </div>
  )
}

const opcion = 'cursor-pointer rounded-xl border-[1.5px] border-linea has-checked:border-accion has-checked:ring-1 has-checked:ring-accion has-focus-visible:outline-3 has-focus-visible:outline-enlace'

function Editor({ producto: p }: { producto: Producto }) {
  const { usuario } = useSesion()
  const navegar = useNavigate()
  const { state } = useLocation()
  const [color, setColor] = useState<string>(p.colores.find((c) => c.toUpperCase() === state?.color) ?? p.colores[0])
  const [medida, setMedida] = useState<string | null>(null)
  const [tecnicaId, setTecnicaId] = useState<number | null>(p.tecnicas[0]?.id ?? null)
  const [texto, setTexto] = useState<string>(state?.texto ?? '')
  const [diseno, setDiseno] = useState<string | null>(usuario ? (state?.diseno ?? null) : null)
  const vista = useRef<HTMLDivElement>(null)
  const [acceso, setAcceso] = useState(false)
  const [cantidad, setCantidad] = useState(1)
  const [subiendo, setSubiendo] = useState(false)
  const [faltaMedida, setFaltaMedida] = useState(false)

  const tecnica = p.tecnicas.find((t) => t.id === tecnicaId) ?? null
  const precio = p.precio + (tecnica?.precio ?? 0)
  const maximo = Math.min(1000, p.stock)

  const subir = async (archivo?: File) => {
    if (!archivo) return
    setSubiendo(true)
    try {
      setDiseno((await subirImagen<{ url: string }>('/imagenes', archivo)).url)
    } catch (e) {
      avisar(e)
    } finally {
      setSubiendo(false)
    }
  }

  const agregar = () => {
    if (p.medidas.length > 0 && !medida) {
      setFaltaMedida(true)
      document.getElementById('medidas')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      return
    }
    volarAlCarrito(vista.current?.firstElementChild as HTMLElement)
    carrito.agregar({
      productoId: p.id, nombre: p.nombre, silueta: p.silueta, tecnicaId, tecnica: tecnica?.nombre ?? null,
      precio, cantidad, color, medida, texto: texto.trim(), disenoUrl: diseno,
    })
    toast.success(`${p.nombre} está en tu carrito`, { action: { label: 'Ver carrito', onClick: () => navegar('/carrito') } })
  }

  return (
    <div className="grid gap-8 md:grid-cols-2 lg:gap-14">
      <div className="z-10 md:sticky md:top-24 md:self-start">
        <div ref={vista}>
          <FotoProducto grande silueta={p.silueta} nombre={p.nombre} color={color} texto={texto} imagen={diseno} className="mx-auto aspect-square w-full rounded-[2rem] max-md:max-w-[45dvh]" titulo={`Vista previa de ${p.nombre}`} />
        </div>
        <p className="mt-3 text-sm text-suave">Vista orientativa. Antes de imprimir te enviamos un boceto para que lo apruebes.</p>
        {p.imagenUrl && <img src={p.imagenUrl} alt={p.nombre} className="mt-4 w-32 rounded-lg" />}
      </div>

      <div className="grid content-start gap-7">
        <div>
          <h1 className="text-4xl md:text-5xl">{p.nombre}</h1>
          {p.calificacion !== null && (
            <a href="#resenas" className="mt-3 inline-flex items-center gap-2 font-medium hover:underline"><Estrellas valor={p.calificacion} />{p.cantidadResenas} {p.cantidadResenas === 1 ? 'reseña' : 'reseñas'}</a>
          )}
          <p className="mt-2 text-lg text-suave">{p.descripcion}</p>
        </div>

        <Colores colores={p.colores} valor={color} cambiar={setColor} nombre="color" />

        {p.medidas.length > 0 && (
          <fieldset id="medidas" aria-describedby={faltaMedida ? 'falta-medida' : undefined}>
            <legend className="mb-2 font-semibold">Medida</legend>
            <div className="flex flex-wrap gap-2">
              {p.medidas.map((m) => (
                <label key={m} className={`${opcion} grid min-h-11 min-w-12 place-items-center px-3 font-medium has-checked:bg-accion has-checked:text-sobre-accion`}>
                  <input type="radio" name="medida" className="sr-only" checked={m === medida} onChange={() => { setMedida(m); setFaltaMedida(false) }} />{m}
                </label>
              ))}
            </div>
            {faltaMedida && <p id="falta-medida" role="alert" className="mt-2 text-peligro">Elige una medida para continuar.</p>}
          </fieldset>
        )}

        {p.tecnicas.length > 0 && (
          <fieldset>
            <legend className="mb-2 font-semibold">Técnica</legend>
            <div className="grid gap-2">
              {p.tecnicas.map((t) => (
                <label key={t.id} className={`${opcion} flex items-start justify-between gap-4 p-3.5`}>
                  <input type="radio" name="tecnica" className="sr-only" checked={t.id === tecnicaId} onChange={() => setTecnicaId(t.id)} />
                  <span><span className="font-semibold">{t.nombre}</span><span className="block text-sm text-suave">{t.descripcion}</span></span>
                  <span className="font-medium whitespace-nowrap">{t.precio > 0 ? `+ ${dinero(t.precio)}` : 'Incluida'}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <div>
          <label htmlFor="texto" className="mb-1.5 block font-semibold">Texto</label>
          <input id="texto" className="campo" maxLength={60} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Nombre, frase o marca" />
        </div>

        <div>
          <p className="mb-1.5 font-semibold">Tu diseño</p>
          {!usuario ? (
            <Boton variante="suave" className="w-full" onClick={() => setAcceso(true)}><ImagePlus className="size-5" aria-hidden />Subir mi diseño</Boton>
          ) : diseno ? (
            <div className="flex items-center gap-3">
              <img src={diseno} alt="Diseño subido" className="size-14 rounded-lg border border-linea bg-white object-contain" />
              <Boton variante="peligro" onClick={() => setDiseno(null)}><X className="size-4" aria-hidden />Quitar diseño</Boton>
            </div>
          ) : (
            <label className="flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-suave/60 px-4 font-semibold hover:border-tinta has-focus-visible:outline-3 has-focus-visible:outline-enlace">
              <ImagePlus className="size-5" aria-hidden />{subiendo ? 'Subiendo diseño' : 'Subir imagen (PNG, JPG o WebP, hasta 5 MB)'}
              <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={subiendo} onChange={(e) => subir(e.target.files?.[0])} />
            </label>
          )}
        </div>

        <DialogoAcceso abierto={acceso && !usuario} cerrar={() => setAcceso(false)} motivo="Guardamos tu imagen en tu cuenta para que el taller la use." />

        <div className="flex flex-wrap items-center gap-4 border-t border-linea pt-6">
          <Cantidad valor={cantidad} maximo={maximo} cambiar={setCantidad} />
          <p className="mr-auto" aria-live="polite">
            <span className="block text-2xl font-bold">{dinero(precio * cantidad)}</span>
            <span className="text-sm text-suave">{p.stock === 0 ? 'Agotado por ahora' : p.stock <= 10 ? `Quedan ${p.stock}` : 'más ITBIS'}</span>
          </p>
          {usuario?.rol !== 'Administrador' && (
            <Boton onClick={agregar} disabled={p.stock === 0 || subiendo} className="w-full text-lg sm:w-auto">Añadir al carrito</Boton>
          )}
        </div>
      </div>
    </div>
  )
}

export function Cantidad({ valor, maximo = 1000, cambiar }: { valor: number; maximo?: number; cambiar: (n: number) => void }) {
  const fijar = (n: number) => cambiar(Math.max(1, Math.min(Math.max(1, maximo), Math.trunc(n) || 1)))
  const boton = 'grid size-11 place-items-center disabled:opacity-35'
  return (
    <div className="inline-flex items-center rounded-xl border-[1.5px] border-linea bg-papel">
      <button type="button" className={boton} aria-label="Quitar uno" disabled={valor <= 1} onClick={() => fijar(valor - 1)}><Minus className="size-4" /></button>
      <input inputMode="numeric" aria-label="Cantidad" className="h-11 w-12 bg-transparent text-center font-semibold" value={valor} onChange={(e) => fijar(Number(e.target.value.replace(/\D/g, '')))} />
      <button type="button" className={boton} aria-label="Añadir uno" disabled={valor >= maximo} onClick={() => fijar(valor + 1)}><Plus className="size-4" /></button>
    </div>
  )
}
