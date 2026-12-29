import { useQuery, useQueryClient } from '@tanstack/react-query'
import { BadgeCheck, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { api, avisar, ErrorApi } from '../lib/api'
import { consultas, useSesion } from '../lib/datos'
import { fecha } from '../lib/formato'
import type { Resena } from '../lib/tipos'
import { ElegirEstrellas, Estrellas } from './Estrellas'
import { DialogoAcceso } from './FormularioAcceso'
import { atributos, Avatar, Boton, Campo, Dialogo } from './ui'

function useRefrescar() {
  const cliente = useQueryClient()
  return () => ['resenas', 'productos'].forEach((k) => cliente.invalidateQueries({ queryKey: [k] }))
}

export function TarjetaResena({ resena: r, conProducto, borrar }: { resena: Resena; conProducto?: boolean; borrar?: () => void }) {
  return (
    <article className="flex h-full flex-col gap-3 rounded-2xl bg-hoja p-5 sm:p-6">
      <Estrellas valor={r.estrellas} className="size-5" />
      <p className="flex-1 break-words">{r.comentario}</p>
      <div className="flex items-center gap-3">
        <Avatar foto={r.fotoUrl} nombre="" />
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-semibold">{r.nombre}</p>
          <p className="text-suave">{conProducto ? r.producto : fecha(r.fecha)}</p>
          {r.compraVerificada && <p className="flex items-center gap-1 font-semibold text-exito"><BadgeCheck className="size-4" aria-hidden />Compra verificada</p>}
        </div>
        {borrar && <button type="button" onClick={borrar} aria-label={`Eliminar la reseña de ${r.nombre}`} className="grid size-11 place-items-center rounded-lg text-peligro hover:bg-peligro/10"><Trash2 className="size-5" /></button>}
      </div>
    </article>
  )
}

export function DialogoResena({ abierto, cerrar, productoId, producto }: { abierto: boolean; cerrar: () => void; productoId: number; producto: string }) {
  const { usuario } = useSesion()
  const { data } = useQuery({ ...consultas.resenas(productoId), enabled: abierto })
  const mia = data?.find((r) => r.usuarioId === usuario?.id)
  return (
    <Dialogo abierto={abierto} cerrar={cerrar} titulo={`¿Qué te pareció: ${producto}?`}>
      {data ? <FormularioResena key={mia?.id ?? 0} productoId={productoId} previa={mia} listo={cerrar} /> : <p className="text-suave">Cargando</p>}
    </Dialogo>
  )
}

function FormularioResena({ productoId, previa, listo }: { productoId: number; previa?: Resena; listo: () => void }) {
  const refrescar = useRefrescar()
  const [estrellas, setEstrellas] = useState(previa?.estrellas ?? 0)
  const [comentario, setComentario] = useState(previa?.comentario ?? '')
  const [errores, setErrores] = useState<{ estrellas?: string; comentario?: string }>({})
  const [enviando, setEnviando] = useState(false)

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const nuevos = {
      estrellas: estrellas ? undefined : 'Elige de 1 a 5 estrellas.',
      comentario: comentario.trim().length < 10 ? 'Cuéntanos un poco más, al menos 10 caracteres.' : undefined,
    }
    setErrores(nuevos)
    if (nuevos.estrellas || nuevos.comentario) return
    setEnviando(true)
    try {
      await api(`/productos/${productoId}/resena`, 'PUT', { estrellas, comentario })
      toast.success(previa ? 'Reseña actualizada' : 'Gracias por tu reseña')
      refrescar()
      listo()
    } catch (error) {
      const mensaje = error instanceof ErrorApi ? error.campos.Comentario?.[0] : undefined
      if (mensaje) setErrores({ comentario: mensaje })
      else avisar(error)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="grid gap-5">
      <ElegirEstrellas valor={estrellas} cambiar={(n) => { setEstrellas(n); setErrores((x) => ({ ...x, estrellas: undefined })) }} error={errores.estrellas} />
      <Campo id="opinion" etiqueta="Tu opinión" error={errores.comentario} ayuda={`${comentario.length} de 500 caracteres`}>
        <textarea {...atributos('opinion', errores.comentario)} rows={4} maxLength={500} value={comentario} placeholder="La calidad de la impresión, el color, la entrega"
          onChange={(e) => { setComentario(e.target.value); setErrores((x) => ({ ...x, comentario: undefined })) }} />
      </Campo>
      <Boton type="submit" cargando={enviando}>{previa ? 'Guardar cambios' : 'Publicar reseña'}</Boton>
    </form>
  )
}

export function Resenas({ productoId, producto }: { productoId: number; producto: string }) {
  const { usuario } = useSesion()
  const { data = [] } = useQuery(consultas.resenas(productoId))
  const refrescar = useRefrescar()
  const [dialogo, setDialogo] = useState<'acceso' | 'resena' | null>(null)
  const [borrando, setBorrando] = useState<Resena | null>(null)
  const esAdmin = usuario?.rol === 'Administrador'
  const promedio = data.length ? data.reduce((s, r) => s + r.estrellas, 0) / data.length : 0
  const mia = data.find((r) => r.usuarioId === usuario?.id)

  const borrar = async () => {
    try {
      await api(`/resenas/${borrando!.id}`, 'DELETE')
      toast.success('Reseña eliminada')
      refrescar()
    } catch (e) {
      avisar(e)
    }
    setBorrando(null)
  }

  const escribir = !esAdmin && (
    <Boton variante={data.length ? 'borde' : 'principal'} onClick={() => setDialogo(usuario ? 'resena' : 'acceso')}>{mia ? 'Editar mi reseña' : 'Escribir una reseña'}</Boton>
  )

  return (
    <section id="resenas" className="mt-20">
      <h2 className="mb-6 text-3xl">Reseñas</h2>
      {data.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-3xl bg-hoja p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div><h3 className="text-xl">Todavía nadie ha opinado</h3><p className="mt-1 text-suave">Tu experiencia ayuda a otros a elegir.</p></div>
          {escribir}
        </div>
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-[18rem_1fr]">
          <div className="grid gap-4">
            <p className="flex items-center gap-3"><span className="text-5xl font-extrabold">{promedio.toLocaleString('es-DO', { maximumFractionDigits: 1 })}</span>
              <span><Estrellas valor={promedio} className="size-5" /><span className="block text-suave">{data.length} {data.length === 1 ? 'reseña' : 'reseñas'}</span></span></p>
            <dl className="grid gap-1.5">
              {[5, 4, 3, 2, 1].map((n) => {
                const cuantas = data.filter((r) => r.estrellas === n).length
                return (
                  <div key={n} className="grid grid-cols-[5.5rem_1fr_1.5rem] items-center gap-2 text-sm">
                    <dt>{n} {n === 1 ? 'estrella' : 'estrellas'}</dt>
                    <dd className="h-2 overflow-hidden rounded-full bg-linea" aria-hidden><span className="block h-full rounded-full bg-[#f5a300]" style={{ width: `${(cuantas / data.length) * 100}%` }} /></dd>
                    <dd className="text-right text-suave">{cuantas}</dd>
                  </div>
                )
              })}
            </dl>
            {escribir}
          </div>
          <ul className="grid gap-4 md:grid-cols-2">
            {data.map((r) => <li key={r.id}><TarjetaResena resena={r} borrar={esAdmin || r.usuarioId === usuario?.id ? () => setBorrando(r) : undefined} /></li>)}
          </ul>
        </div>
      )}
      <DialogoAcceso abierto={dialogo === 'acceso' && !usuario} cerrar={() => setDialogo((d) => (d === 'acceso' ? null : d))} listo={(u) => setDialogo(u.rol === 'Cliente' ? 'resena' : null)} motivo="Las reseñas las escriben clientes registrados." />
      <DialogoResena abierto={dialogo === 'resena' && usuario?.rol === 'Cliente'} cerrar={() => setDialogo(null)} productoId={productoId} producto={producto} />
      <Dialogo abierto={borrando !== null} cerrar={() => setBorrando(null)} titulo="¿Eliminar esta reseña?">
        <p className="mb-5">Deja de verse en la tienda y no se puede recuperar.</p>
        <div className="flex flex-wrap gap-3"><Boton onClick={borrar}>Eliminar reseña</Boton><Boton variante="borde" onClick={() => setBorrando(null)}>Conservar</Boton></div>
      </Dialogo>
    </section>
  )
}
