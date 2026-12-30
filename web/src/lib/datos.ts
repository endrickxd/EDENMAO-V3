import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './api'
import type { Categoria, Pedido, PedidoResumen, Producto, Resena, Tienda, Usuario } from './tipos'

export const consultas = {
  yo: queryOptions({ queryKey: ['yo'], queryFn: async () => (await api<Usuario | null>('/auth/yo')) ?? null, staleTime: Infinity }),
  tienda: queryOptions({ queryKey: ['tienda'], queryFn: () => api<Tienda>('/tienda'), staleTime: Infinity }),
  categorias: queryOptions({ queryKey: ['categorias'], queryFn: () => api<Categoria[]>('/categorias') }),
  productos: queryOptions({ queryKey: ['productos'], queryFn: () => api<Producto[]>('/productos') }),
  resenas: (productoId: number) => queryOptions({
    queryKey: ['resenas', productoId],
    queryFn: () => api<Resena[]>(`/productos/${productoId}/resenas`),
  }),
  resenasRecientes: queryOptions({ queryKey: ['resenas', 'recientes'], queryFn: () => api<Resena[]>('/resenas') }),
  pedidos: (admin: boolean) => queryOptions({
    queryKey: ['pedidos', admin],
    queryFn: () => api<PedidoResumen[]>(admin ? '/admin/pedidos' : '/pedidos'),
    refetchInterval: 20_000,
  }),
  pedido: (codigo: string, admin: boolean) => queryOptions({
    queryKey: ['pedido', codigo, admin],
    queryFn: () => api<Pedido>(`${admin ? '/admin' : ''}/pedidos/${codigo}`),
    refetchInterval: 15_000,
  }),
}

export function useSesion() {
  const { data, isPending } = useQuery(consultas.yo)
  const cliente = useQueryClient()
  return {
    usuario: data ?? null,
    cargando: isPending,
    guardar(usuario: Usuario | null) {
      cliente.removeQueries({ predicate: (q) => ['pedidos', 'pedido', 'resumen', 'clientes'].includes(String(q.queryKey[0])) })
      cliente.setQueryData(consultas.yo.queryKey, usuario)
    },
    actualizar: (usuario: Usuario) => cliente.setQueryData(consultas.yo.queryKey, usuario),
  }
}
