import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'
import { DialogoAcceso } from '../componentes/FormularioAcceso'
import { FotoProducto } from '../componentes/FotoProducto'
import { atributos, Aviso, Boton, BotonEnlace, Campo, Confirmar } from '../componentes/ui'
import { api, repartirErrores } from '../lib/api'
import { carrito, totales, useCarrito, type Articulo } from '../lib/carrito'
import { consultas, useSesion } from '../lib/datos'
import { dinero, nombreColor } from '../lib/formato'
import { reglaTelefono } from '../lib/reglas'
import type { Pedido, Usuario } from '../lib/tipos'
import { Cantidad } from './Personalizar'

const esquema = z.object({
  telefono: reglaTelefono,
  direccion: z.string().trim().min(1, 'Escribe la dirección de entrega.').max(200, 'Usa 200 caracteres como máximo.'),
  notas: z.string().max(500, 'Usa 500 caracteres como máximo.'),
})

export function Carrito() {
  const articulos = useCarrito()
  const [acceso, setAcceso] = useState(false)
  const [quitando, setQuitando] = useState<Articulo | null>(null)
  const { usuario } = useSesion()
  const { data: tienda } = useQuery(consultas.tienda)
  const porcentaje = tienda?.porcentajeItbis ?? 18
  const { subtotal, itbis, total } = totales(articulos, porcentaje)

  const quitar = () => {
    if (!quitando) return
    carrito.quitar(quitando.clave)
    toast(`Quitaste ${quitando.nombre}`, { action: { label: 'Deshacer', onClick: () => carrito.agregar(quitando) } })
    setQuitando(null)
  }

  if (articulos.length === 0)
    return (
      <Aviso titulo="Tu carrito está vacío" accion={<BotonEnlace to="/catalogo">Elegir un producto</BotonEnlace>}>
        Personaliza una camiseta, una taza o un afiche y aparecerá aquí.
      </Aviso>
    )

  return (
    <div className="contenedor py-10">
      <title>Carrito | SurPrint</title>
      <h1 className="mb-8 text-4xl md:text-5xl">Tu carrito</h1>
      <div className="grid gap-10 lg:grid-cols-[1fr_24rem]">
        <ul className="divide-y divide-linea border-y border-linea">
          <AnimatePresence initial={false}>
          {articulos.map((a) => (
            <motion.li key={a.clave} exit={{ opacity: 0, x: -80, height: 0 }} transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }} className="overflow-hidden">
            <div className="flex gap-4 py-5">
              <FotoProducto silueta={a.silueta} nombre={a.nombre} color={a.color} texto={a.texto} imagen={a.disenoUrl} className="size-24 shrink-0 rounded-xl sm:size-32" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex flex-wrap justify-between gap-x-4">
                  <h2 className="text-lg">{a.nombre}</h2>
                  <p className="font-bold">{dinero(a.precio * a.cantidad)}</p>
                </div>
                <p className="text-sm break-words text-suave">
                  {[a.tecnica, nombreColor(a.color), a.medida, a.texto && `“${a.texto}”`].filter(Boolean).join(', ')}
                </p>
                <div className="mt-auto flex items-center justify-between">
                  <Cantidad valor={a.cantidad} cambiar={(n) => carrito.cantidad(a.clave, n)} />
                  <button type="button" onClick={() => setQuitando(a)} aria-label={`Quitar ${a.nombre}`} className="grid size-11 place-items-center rounded-lg text-suave hover:text-peligro">
                    <Trash2 className="size-5" />
                  </button>
                </div>
              </div>
            </div>
            </motion.li>
          ))}
          </AnimatePresence>
        </ul>
        <aside className="self-start rounded-3xl bg-hoja p-5 sm:p-7 lg:sticky lg:top-24">
          <dl className="mb-6 grid grid-cols-2 gap-y-1.5 [&_dd]:text-right">
            <dt className="text-suave">Subtotal</dt><dd>{dinero(subtotal)}</dd>
            <dt className="text-suave">ITBIS ({porcentaje} %)</dt><dd>{dinero(itbis)}</dd>
            <dt className="mt-2 text-xl font-bold">Total</dt><dd className="mt-2 text-xl font-bold">{dinero(total)}</dd>
          </dl>
          {usuario
            ? <Entrega usuario={usuario} />
            : <Boton onClick={() => setAcceso(true)} className="w-full">Entrar para hacer el pedido</Boton>}
        </aside>
      </div>
      <Confirmar abierto={quitando !== null} cerrar={() => setQuitando(null)} titulo="¿Quitar este producto?" accion="Quitar del carrito" conservar="Conservarlo" confirmar={quitar}>
        {quitando && (
          <div className="flex items-center gap-4">
            <FotoProducto silueta={quitando.silueta} nombre={quitando.nombre} color={quitando.color} texto={quitando.texto} imagen={quitando.disenoUrl} className="size-24 shrink-0 rounded-xl" />
            <div className="min-w-0">
              <p className="text-lg font-bold">{quitando.nombre}</p>
              <p className="text-suave">{quitando.cantidad} {quitando.cantidad === 1 ? 'unidad' : 'unidades'}, {dinero(quitando.precio * quitando.cantidad)}</p>
              {(quitando.texto || quitando.disenoUrl) && <p className="mt-1 text-suave">También se quita el diseño que le pusiste.</p>}
            </div>
          </div>
        )}
      </Confirmar>
      <DialogoAcceso abierto={acceso && !usuario} cerrar={() => setAcceso(false)} motivo="Tu carrito se queda como está." />
    </div>
  )
}

function Entrega({ usuario }: { usuario: Usuario }) {
  const navegar = useNavigate()
  const cliente = useQueryClient()
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof esquema>>({
    resolver: zodResolver(esquema),
    defaultValues: { telefono: usuario.telefono ?? '', direccion: usuario.direccion ?? '', notas: '' },
  })

  const enviar = handleSubmit(async (datos) => {
    try {
      const pedido = await api<Pedido>('/pedidos', 'POST', {
        ...datos,
        claveSolicitud: carrito.claveSolicitud(),
        lineas: carrito.leer().map(({ productoId, tecnicaId, cantidad, color, medida, texto, disenoUrl }) =>
          ({ productoId, tecnicaId, cantidad, color, medida, texto, disenoUrl })),
      })
      navegar(`/pedidos/${pedido.codigo}`)
      carrito.vaciar()
      cliente.invalidateQueries({ queryKey: ['productos'] })
      cliente.invalidateQueries({ queryKey: ['pedidos'] })
      toast.success(`Pedido ${pedido.codigo} recibido`)
    } catch (e) {
      repartirErrores(e, setError, ['telefono', 'direccion', 'notas'])
      cliente.invalidateQueries({ queryKey: ['productos'] })
    }
  })

  return (
    <form onSubmit={enviar} noValidate className="grid gap-4">
      <Campo id="telefono" etiqueta="WhatsApp o teléfono" error={errors.telefono?.message}>
        <input {...atributos('telefono', errors.telefono?.message)} type="tel" autoComplete="tel" {...register('telefono')} />
      </Campo>
      <Campo id="direccion" etiqueta="Dirección de entrega" error={errors.direccion?.message}>
        <input {...atributos('direccion', errors.direccion?.message)} autoComplete="street-address" maxLength={200} {...register('direccion')} />
      </Campo>
      <Campo id="notas" etiqueta="Notas para el taller (opcional)" error={errors.notas?.message}>
        <textarea {...atributos('notas', errors.notas?.message)} rows={3} maxLength={500} {...register('notas')} />
      </Campo>
      <Boton type="submit" cargando={isSubmitting} className="text-lg">Hacer pedido</Boton>
      <p className="text-sm text-suave">El pago se coordina con la tienda. No imprimimos nada hasta que apruebes el boceto.</p>
    </form>
  )
}
