import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Avatar, Boton, Cargando, FalloDeCarga } from '../../componentes/ui'
import { api, avisar } from '../../lib/api'
import { fecha } from '../../lib/formato'
import type { Cliente } from '../../lib/tipos'

export default function AdminClientes() {
  const { data, isPending, error, refetch } = useQuery({ queryKey: ['clientes'], queryFn: () => api<Cliente[]>('/admin/clientes') })
  const cliente = useQueryClient()
  if (isPending) return <Cargando texto="Cargando clientes" />
  if (error) return <FalloDeCarga error={error} reintentar={refetch} />

  const alternar = async (c: Cliente) => {
    try {
      await api(`/admin/clientes/${c.id}/activo?activo=${!c.activo}`, 'PUT')
      toast.success(c.activo ? `Cuenta de ${c.nombre} desactivada` : `Cuenta de ${c.nombre} activada`)
      cliente.invalidateQueries({ queryKey: ['clientes'] })
    } catch (e) {
      avisar(e)
    }
  }

  return (
    <>
      <h1 className="mb-6 text-4xl">Clientes</h1>
      <ul className="divide-y divide-linea rounded-2xl bg-hoja px-2">
        {data.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-4 p-4">
            <Avatar foto={c.fotoUrl} nombre="" className={`size-12 ${c.activo ? '' : 'grayscale'}`} />
            <div className="min-w-0 flex-1 basis-52">
              <strong>{c.nombre}</strong>{!c.activo && <span className="ml-2 text-sm text-peligro">Desactivada</span>}
              <p className="text-sm break-words text-suave">{c.email}{c.telefono && `, ${c.telefono}`}</p>
              <p className="text-sm text-suave">{c.pedidos} {c.pedidos === 1 ? 'pedido' : 'pedidos'}, cliente desde el {fecha(c.fechaRegistro)}</p>
            </div>
            <Boton variante={c.activo ? 'peligro' : 'borde'} onClick={() => alternar(c)}>{c.activo ? 'Desactivar' : 'Activar'}</Boton>
          </li>
        ))}
      </ul>
    </>
  )
}
