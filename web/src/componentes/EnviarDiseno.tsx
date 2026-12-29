import { useQuery } from '@tanstack/react-query'
import { ImagePlus, MessageCircle } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { subirImagen } from '../lib/api'
import { consultas, useSesion } from '../lib/datos'
import { FormularioAcceso } from './FormularioAcceso'
import { FotoProducto } from './FotoProducto'
import { Boton, claseBoton, Dialogo } from './ui'

export function EnviarDiseno({ abierto, cerrar }: { abierto: boolean; cerrar: () => void }) {
  return (
    <Dialogo abierto={abierto} cerrar={cerrar} titulo="Envía tu diseño" ancho="w-[min(46rem,calc(100%-1.5rem))]"><Contenido /></Dialogo>
  )
}

function Contenido() {
  const { usuario } = useSesion()
  const { data: productos = [] } = useQuery(consultas.productos)
  const { data: tienda } = useQuery(consultas.tienda)
  const navegar = useNavigate()
  const [elegido, setElegido] = useState<number | null>(null)
  const [diseno, setDiseno] = useState<string | null>(null)
  const [subiendo, setSubiendo] = useState(false)
  const [acceso, setAcceso] = useState(false)
  const [error, setError] = useState('')
  const producto = productos.find((p) => p.id === elegido) ?? productos[0]
  if (!producto) return <p className="text-suave">Cargando productos</p>

  const subir = async (archivo?: File) => {
    if (!archivo) return
    setSubiendo(true)
    setError('')
    try {
      setDiseno((await subirImagen<{ url: string }>('/imagenes', archivo)).url)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos subir la imagen.')
    } finally {
      setSubiendo(false)
    }
  }

  if (acceso && !usuario)
    return (
      <div className="mx-auto max-w-md">
        <p className="mb-5 text-suave">Entra a tu cuenta para guardar tu imagen y seguir el pedido.</p>
        <FormularioAcceso nuevo={false} listo={() => setAcceso(false)} />
        <div className="mt-4 flex flex-wrap gap-2">
          <Boton variante="borde" onClick={() => navegar('/registro')}>Crear una cuenta</Boton>
          <Boton variante="borde" onClick={() => setAcceso(false)}>Volver</Boton>
        </div>
      </div>
    )

  return (
    <div className="grid gap-6 md:grid-cols-2 md:gap-8">
      <FotoProducto grande silueta={producto.silueta} nombre={producto.nombre} color={producto.colores[0]} imagen={diseno} texto={diseno ? null : 'Tu diseño aquí'} className="mx-auto aspect-square w-full rounded-3xl max-md:max-w-56" titulo={`Tu diseño en ${producto.nombre}`} />
      <div className="grid content-start gap-5">
        <div>
          <label htmlFor="producto-diseno" className="mb-1.5 block font-semibold">¿Dónde lo imprimimos?</label>
          <select id="producto-diseno" className="campo" value={producto.id} onChange={(e) => setElegido(Number(e.target.value))}>
            {productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </div>
        <div>
          {usuario ? (
            <label className={claseBoton('suave', 'w-full cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-enlace')}>
              <ImagePlus className="size-5 shrink-0" aria-hidden />{subiendo ? 'Subiendo diseño' : diseno ? 'Cambiar imagen' : 'Subir mi imagen'}
              <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={subiendo} onChange={(e) => subir(e.target.files?.[0])} />
            </label>
          ) : <Boton variante="suave" className="w-full" onClick={() => setAcceso(true)}><ImagePlus className="size-5" aria-hidden />Subir mi imagen</Boton>}
          <p className={`mt-1.5 text-sm ${error ? 'text-peligro' : 'text-suave'}`} role={error ? 'alert' : undefined}>{error || 'PNG, JPG o WebP, hasta 5 MB.'}</p>
        </div>
        <Boton disabled={!diseno || subiendo} onClick={() => navegar(`/producto/${producto.id}`, { state: { diseno } })}>Continuar con mi diseño</Boton>
        {tienda && (
          <div className="border-t border-linea pt-5">
            <p className="mb-3">¿Lo tienes en otro formato o necesitas ayuda? Mándalo por WhatsApp.</p>
            <a href={tienda.enlaceWhatsapp} target="_blank" rel="noreferrer" className={claseBoton('whatsapp', 'w-full')}><MessageCircle className="size-5" aria-hidden />Escribir al {tienda.whatsapp}</a>
          </div>
        )}
      </div>
    </div>
  )
}
