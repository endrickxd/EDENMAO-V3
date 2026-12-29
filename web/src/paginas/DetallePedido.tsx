import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, FileText, ImagePlus, MessageCircle, Star } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'
import { LineaDeTiempo } from '../componentes/LineaDeTiempo'
import { DialogoResena } from '../componentes/Resenas'
import { FotoProducto } from '../componentes/FotoProducto'
import { atributos, Boton, Campo, Cargando, claseBoton, Dialogo, Etiqueta, FalloDeCarga } from '../componentes/ui'
import { api, avisar, subirImagen } from '../lib/api'
import { consultas } from '../lib/datos'
import { dinero, fecha, nombreColor } from '../lib/formato'
import { estados, type Pedido } from '../lib/tipos'

export function DetallePedido({ admin = false }: { admin?: boolean }) {
  const { codigo = '' } = useParams()
  const consulta = consultas.pedido(codigo, admin)
  const { data: pedido, isPending, error, refetch } = useQuery(consulta)
  const cliente = useQueryClient()
  const [ocupado, setOcupado] = useState(false)
  const [resena, setResena] = useState<{ id: number; nombre: string } | null>(null)
  const [dialogo, setDialogo] = useState<'cambios' | 'cancelar' | null>(null)

  if (isPending) return <Cargando texto="Buscando el pedido" />
  if (error) return <FalloDeCarga error={error} reintentar={refetch} />

  const ejecutar = async (accion: string, cuerpo: unknown, mensaje: string) => {
    setOcupado(true)
    try {
      const nuevo = await api<Pedido>(`${admin ? '/admin' : ''}/pedidos/${codigo}/${accion}`, 'POST', cuerpo)
      cliente.setQueryData(consulta.queryKey, nuevo)
      for (const clave of ['pedidos', 'resumen', 'productos']) cliente.invalidateQueries({ queryKey: [clave] })
      setDialogo(null)
      toast.success(mensaje)
    } catch (e) {
      avisar(e)
      refetch()
    } finally {
      setOcupado(false)
    }
  }

  const porAprobar = !admin && pedido.estado === 'EsperandoAprobacion'

  return (
    <div className={admin ? '' : 'contenedor py-10'}>
      <title>{`Pedido ${pedido.codigo} | SurPrint`}</title>
      <Link to={admin ? '/admin' : '/pedidos'} className="mb-4 inline-flex min-h-11 items-center gap-2 font-semibold text-enlace">
        <ArrowLeft className="size-4" aria-hidden />{admin ? 'Todos los pedidos' : 'Mis pedidos'}
      </Link>
      <div className="mb-8 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-3xl sm:text-4xl">Pedido {pedido.codigo}</h1><Etiqueta estado={pedido.estado} />
        <p className="w-full text-suave">{fecha(pedido.fecha)}{admin && `, ${pedido.cliente}`}</p>
      </div>

      <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
        <div className="grid content-start gap-8">
          <LineaDeTiempo pedido={pedido} />
          {admin && pedido.siguientePaso && <Avance key={pedido.estado} pedido={pedido} ocupado={ocupado} avanzar={(c) => ejecutar('avanzar', c, `Pedido en estado: ${estados[pedido.siguientePaso!].nombre}`)} />}
          {admin && pedido.estado === 'EsperandoAprobacion' && <p className="rounded-xl bg-hoja p-4">El cliente está revisando el boceto. Podrás continuar cuando lo apruebe.</p>}
          {pedido.sePuedeCancelar && <Boton variante="peligro" className="justify-self-start" onClick={() => setDialogo('cancelar')}>Cancelar pedido</Boton>}
        </div>

        <div className="grid content-start gap-8">
          <AnimatePresence>
            {pedido.pruebaUrl && (
              <motion.section key="boceto" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
                className={`rounded-2xl p-5 sm:p-6 ${porAprobar ? 'bg-amarillo text-marino' : 'bg-hoja'}`}>
                <h2 className="text-2xl">{porAprobar ? '¿Lo imprimimos así?' : 'Boceto'}</h2>
                <a href={pedido.pruebaUrl} target="_blank" rel="noreferrer" className="mt-4 block"><img src={pedido.pruebaUrl} alt="Boceto del pedido, abre en grande" className="max-h-96 w-full rounded-lg bg-white object-contain" /></a>
                {porAprobar && (
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Boton cargando={ocupado} className="bg-azul! text-white!" onClick={() => ejecutar('aprobar', undefined, 'Diseño aprobado. Empezamos a producir.')}>Aprobar diseño</Boton>
                    <Boton variante="borde" className="border-marino/50!" disabled={ocupado} onClick={() => setDialogo('cambios')}>Pedir cambios</Boton>
                  </div>
                )}
              </motion.section>
            )}
          </AnimatePresence>

          <section>
            <h2 className="mb-3 text-2xl">Productos</h2>
            <ul className="divide-y divide-linea border-y border-linea">
              {pedido.lineas.map((l, i) => (
                <li key={i} className="flex gap-4 py-4">
                  <FotoProducto silueta={l.silueta} nombre={l.producto} color={l.color ?? undefined} texto={l.texto} imagen={l.disenoUrl} className="size-20 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-3"><h3>{l.producto}</h3><p className="font-semibold whitespace-nowrap">{dinero(l.importe)}</p></div>
                    <p className="text-sm break-words text-suave">{[l.tecnica, l.color && nombreColor(l.color), l.medida, l.texto && `“${l.texto}”`].filter(Boolean).join(', ')}</p>
                    <p className="text-sm text-suave">{l.cantidad} x {dinero(l.precioUnitario)}</p>
                    {l.disenoUrl && <a href={l.disenoUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-enlace underline">Ver diseño original</a>}
                    {!admin && pedido.estado === 'Entregado' && (
                      <button type="button" onClick={() => setResena({ id: l.productoId, nombre: l.producto })} className="flex min-h-11 items-center gap-2 font-semibold text-enlace hover:underline"><Star className="size-4" aria-hidden />Calificar este producto</button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <dl className="mt-4 ml-auto grid max-w-xs grid-cols-2 gap-y-1 [&_dd]:text-right">
              <dt className="text-suave">Subtotal</dt><dd>{dinero(pedido.subtotal)}</dd>
              <dt className="text-suave">ITBIS ({pedido.porcentajeItbis} %)</dt><dd>{dinero(pedido.itbis)}</dd>
              <dt className="mt-1 text-lg font-bold">Total</dt><dd className="mt-1 text-lg font-bold">{dinero(pedido.total)}</dd>
            </dl>
          </section>

          <section>
            <h2 className="mb-3 text-2xl">Factura {pedido.facturaNumero}</h2>
            <div className="flex flex-wrap gap-3">
              <a href={pedido.facturaUrl} target="_blank" rel="noreferrer" className={claseBoton('borde')}><FileText className="size-5" aria-hidden />Ver PDF</a>
              <EnviarPorWhatsapp href={admin ? pedido.whatsappCliente : pedido.whatsappTienda} texto={admin ? 'Enviar factura al cliente' : 'Enviar por WhatsApp a la tienda'} />
            </div>
          </section>

          <section>
            <h2 className="mb-2 text-2xl">Entrega</h2>
            <p>{pedido.direccion}</p><p>{pedido.telefono}</p>
            {pedido.notas && <p className="mt-2 break-words text-suave">Notas: {pedido.notas}</p>}
          </section>
        </div>
      </div>

      {resena && <DialogoResena abierto cerrar={() => setResena(null)} productoId={resena.id} producto={resena.nombre} />}
      <Dialogo abierto={dialogo === 'cambios'} cerrar={() => setDialogo(null)} titulo="¿Qué quieres cambiar?">
        <Comentario etiqueta="Cambios" boton="Enviar cambios" obligatorio ocupado={ocupado} enviar={(comentario) => ejecutar('cambios', { comentario }, 'Enviamos tus cambios al taller.')} />
      </Dialogo>
      <Dialogo abierto={dialogo === 'cancelar'} cerrar={() => setDialogo(null)} titulo={`¿Cancelar el pedido ${pedido.codigo}?`}>
        <Comentario etiqueta="Motivo (opcional)" boton="Cancelar pedido" ocupado={ocupado} enviar={(motivo) => ejecutar('cancelar', { motivo: motivo || null }, 'Pedido cancelado.')} />
      </Dialogo>
    </div>
  )
}

function EnviarPorWhatsapp({ href, texto }: { href: string; texto: string }) {
  const [enviado, setEnviado] = useState(0)
  return (
    <a href={href} target="_blank" rel="noreferrer" onClick={() => setEnviado((n) => n + 1)} className={claseBoton('whatsapp', 'relative overflow-hidden')}>
      <motion.span key={enviado} aria-hidden animate={enviado ? { x: [0, 70, -50, 0], y: [0, -30, 24, 0], opacity: [1, 0, 0, 1] } : undefined} transition={{ duration: 0.8 }}>
        <MessageCircle className="size-5" />
      </motion.span>
      {texto}
    </a>
  )
}

function Comentario({ etiqueta, boton, obligatorio, ocupado, enviar }:
  { etiqueta: string; boton: string; obligatorio?: boolean; ocupado: boolean; enviar: (texto: string) => void }) {
  const [texto, setTexto] = useState('')
  const [error, setError] = useState('')
  const alEnviar = (e: FormEvent) => {
    e.preventDefault()
    if (obligatorio && !texto.trim()) return setError('Cuéntanos qué cambiar, por ejemplo el color o el tamaño.')
    enviar(texto.trim())
  }
  return (
    <form onSubmit={alEnviar} className="grid gap-4">
      <Campo id="comentario" etiqueta={etiqueta} error={error}>
        <textarea {...atributos('comentario', error)} rows={4} maxLength={280} autoFocus value={texto} onChange={(e) => { setTexto(e.target.value); setError('') }} />
      </Campo>
      <Boton type="submit" cargando={ocupado}>{boton}</Boton>
    </form>
  )
}

function Avance({ pedido, ocupado, avanzar }: { pedido: Pedido; ocupado: boolean; avanzar: (c: { nota: string; pruebaUrl: string | null }) => void }) {
  const [nota, setNota] = useState('')
  const [prueba, setPrueba] = useState<string | null>(null)
  const pideBoceto = pedido.siguientePaso === 'EsperandoAprobacion'
  const subir = async (archivo?: File) => {
    if (!archivo) return
    try {
      setPrueba((await subirImagen<{ url: string }>('/imagenes', archivo)).url)
    } catch (e) {
      avisar(e)
    }
  }
  return (
    <section className="grid gap-4 rounded-2xl bg-hoja p-5">
      <h2 className="text-xl">Siguiente paso: {estados[pedido.siguientePaso!].nombre.toLowerCase()}</h2>
      {pideBoceto && (
        <div>
          {prueba && <img src={prueba} alt="Boceto que verá el cliente" className="mb-3 max-h-48 rounded-lg bg-white object-contain" />}
          <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-suave/60 px-4 font-semibold hover:border-tinta has-focus-visible:outline-3 has-focus-visible:outline-enlace">
            <ImagePlus className="size-5" aria-hidden />{prueba ? 'Cambiar boceto' : 'Subir boceto para el cliente'}
            <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => subir(e.target.files?.[0])} />
          </label>
        </div>
      )}
      <Campo id="nota" etiqueta="Nota para el cliente (opcional)">
        <input {...atributos('nota')} maxLength={300} value={nota} onChange={(e) => setNota(e.target.value)} />
      </Campo>
      <Boton cargando={ocupado} disabled={pideBoceto && !prueba} onClick={() => avanzar({ nota, pruebaUrl: prueba })}>
        {pideBoceto ? 'Enviar boceto al cliente' : `Pasar a ${estados[pedido.siguientePaso!].nombre.toLowerCase()}`}
      </Boton>
    </section>
  )
}
