import { useSyncExternalStore } from 'react'
import type { Silueta } from './tipos'

export interface Articulo {
  clave: string; productoId: number; nombre: string; silueta: Silueta; tecnicaId: number | null
  tecnica: string | null; precio: number; cantidad: number; color: string; medida: string | null
  texto: string; disenoUrl: string | null
}

const LLAVE = 'carrito'
const oyentes = new Set<() => void>()
let articulos: Articulo[] = leer()

function leer(): Articulo[] {
  try {
    const datos = JSON.parse(localStorage.getItem(LLAVE) ?? '[]')
    return Array.isArray(datos) ? datos : []
  } catch {
    return []
  }
}

function cambiar(nuevos: Articulo[]) {
  articulos = nuevos
  localStorage.setItem(LLAVE, JSON.stringify(nuevos))
  oyentes.forEach((f) => f())
}

if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key !== LLAVE) return
    articulos = leer()
    oyentes.forEach((f) => f())
  })

export const carrito = {
  leer: () => articulos,
  agregar(nuevo: Omit<Articulo, 'clave'>) {
    const clave = [nuevo.productoId, nuevo.tecnicaId, nuevo.color, nuevo.medida, nuevo.texto, nuevo.disenoUrl].join('|')
    const igual = articulos.find((a) => a.clave === clave)
    cambiar(igual
      ? articulos.map((a) => (a === igual ? { ...a, cantidad: a.cantidad + nuevo.cantidad } : a))
      : [...articulos, { ...nuevo, clave }])
  },
  cantidad: (clave: string, cantidad: number) =>
    cambiar(articulos.map((a) => (a.clave === clave ? { ...a, cantidad: Math.min(1000, Math.max(1, cantidad)) } : a))),
  quitar: (clave: string) => cambiar(articulos.filter((a) => a.clave !== clave)),
  vaciar: () => cambiar([]),
}

export const useCarrito = () =>
  useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f) }, carrito.leer)

export function totales(lista: Pick<Articulo, 'precio' | 'cantidad'>[], porcentaje: number) {
  const subtotal = lista.reduce((s, a) => s + a.precio * a.cantidad, 0)
  const itbis = Math.round(subtotal * porcentaje) / 100
  return { subtotal, itbis, total: subtotal + itbis }
}
