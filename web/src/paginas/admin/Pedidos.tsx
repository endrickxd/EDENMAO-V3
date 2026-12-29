import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { Avatar, Cargando, Etiqueta, FalloDeCarga } from '../../componentes/ui'
import { api } from '../../lib/api'
import { consultas } from '../../lib/datos'
import { dinero, fecha } from '../../lib/formato'
import { estados, pasos, type Estado, type Resumen } from '../../lib/tipos'

export default function AdminPedidos() {
  const pedidos = useQuery(consultas.pedidos(true))
  const { data: resumen } = useQuery({ queryKey: ['resumen'], queryFn: () => api<Resumen>('/admin/resumen'), refetchInterval: 20_000 })
  const [filtro, setFiltro] = useState<Estado | null>(null)
  if (pedidos.isPending) return <Cargando texto="Cargando pedidos" />
  if (pedidos.error) return <FalloDeCarga error={pedidos.error} reintentar={pedidos.refetch} />
  const visibles = pedidos.data.filter((p) => !filtro || p.estado === filtro)
  const cuenta = (e: Estado) => resumen?.porEstado.find((x) => x.estado === e)?.cantidad ?? 0

  return (
    <>
      <h1 className="text-4xl">Pedidos</h1>
      {resumen && (
        <p className="mt-2 text-lg text-suave">
          Este mes: <strong className="text-tinta">{dinero(resumen.ventasDelMes)}</strong> en {resumen.pedidosDelMes} {resumen.pedidosDelMes === 1 ? 'pedido' : 'pedidos'}, con ITBIS.
        </p>
      )}
      {resumen && resumen.stockBajo.length > 0 && (
        <p className="mt-4 rounded-lg bg-amarillo px-4 py-3 text-marino">
          <strong>Poco stock:</strong> {resumen.stockBajo.map((s) => `${s.nombre} (${s.stock})`).join(', ')}. <Link to="/admin/productos" className="font-semibold underline">Actualizar productos</Link>
        </p>
      )}
      <div className="-mx-4 my-6 flex gap-2 overflow-x-auto px-4 py-1" role="group" aria-label="Filtrar por estado">
        {[null, ...pasos, 'Cancelado' as const].map((e) => (
          <button key={e ?? 'todos'} type="button" aria-pressed={filtro === e} onClick={() => setFiltro(e)}
            className="min-h-11 shrink-0 rounded-lg border-[1.5px] border-linea px-4 font-medium aria-pressed:border-accion aria-pressed:bg-accion aria-pressed:text-sobre-accion">
            {e ? `${estados[e].nombre} (${cuenta(e)})` : 'Todos'}
          </button>
        ))}
      </div>
      {visibles.length === 0 ? <p className="py-10 text-center text-suave">No hay pedidos en este estado.</p> : (
        <ul className="divide-y divide-linea rounded-xl bg-hoja">
          {visibles.map((p) => (
            <li key={p.codigo}>
              <Link to={`/admin/pedidos/${p.codigo}`} className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-1 p-4 hover:bg-linea/40 md:grid-cols-[auto_1fr_10rem_9rem_8rem]">
                <Avatar foto={p.clienteFoto} nombre="" />
                <span><strong className="block">{p.cliente}</strong><span className="text-sm text-suave">{p.codigo}, {p.unidades} {p.unidades === 1 ? 'unidad' : 'unidades'}</span></span>
                <span className="hidden text-sm text-suave md:block">{fecha(p.fecha)}</span>
                <span className="col-start-2 row-start-2 md:col-start-auto md:row-start-auto"><Etiqueta estado={p.estado} /></span>
                <span className="col-start-3 row-start-1 text-right font-bold whitespace-nowrap md:col-start-auto md:row-start-auto">{dinero(p.total)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
