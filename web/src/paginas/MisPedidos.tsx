import { useQuery } from '@tanstack/react-query'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { Aviso, BotonEnlace, Cargando, Etiqueta, FalloDeCarga } from '../componentes/ui'
import { consultas } from '../lib/datos'
import { dinero, fecha } from '../lib/formato'
import { estados } from '../lib/tipos'

export function MisPedidos() {
  const { data, isPending, error, refetch } = useQuery(consultas.pedidos(false))
  if (isPending) return <Cargando texto="Cargando tus pedidos" />
  if (error) return <FalloDeCarga error={error} reintentar={refetch} />
  if (data.length === 0)
    return (
      <Aviso titulo="Todavía no tienes pedidos" accion={<BotonEnlace to="/catalogo">Hacer el primero</BotonEnlace>}>
        Cuando hagas uno, aquí verás en qué etapa va.
      </Aviso>
    )
  return (
    <div className="contenedor max-w-4xl! py-10">
      <title>Mis pedidos | SurPrint</title>
      <h1 className="mb-8 text-4xl">Mis pedidos</h1>
      <ul className="grid gap-3">
        {data.map((p) => (
          <li key={p.codigo}>
            <Link to={`/pedidos/${p.codigo}`} className={`flex items-center gap-4 rounded-xl border-[1.5px] bg-hoja p-4 hover:border-tinta sm:p-5 ${p.estado === 'EsperandoAprobacion' ? 'border-amarillo' : 'border-linea'}`}>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><h2 className="text-lg [font-stretch:100%]">{p.codigo}</h2><Etiqueta estado={p.estado} /></div>
                <p className="mt-1.5">{estados[p.estado].detalle}</p>
                <p className="text-sm text-suave">{fecha(p.fecha)}, {p.unidades} {p.unidades === 1 ? 'unidad' : 'unidades'}</p>
              </div>
              <p className="font-bold whitespace-nowrap">{dinero(p.total)}</p>
              <ChevronRight className="hidden size-5 text-suave sm:block" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
