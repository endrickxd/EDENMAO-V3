import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { Rejilla } from '../componentes/TarjetaProducto'
import { Aviso, Boton, Cargando, FalloDeCarga } from '../componentes/ui'
import { consultas } from '../lib/datos'

const simplificar = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export function Catalogo() {
  const productos = useQuery(consultas.productos)
  const { data: categorias = [] } = useQuery(consultas.categorias)
  const [filtros, setFiltros] = useSearchParams()
  const buscar = filtros.get('buscar') ?? ''
  const categoria = Number(filtros.get('categoria')) || null

  const filtrar = (clave: string, valor: string) => setFiltros((f) => {
    if (valor) f.set(clave, valor)
    else f.delete(clave)
    return f
  }, { replace: true })

  if (productos.isPending) return <Cargando texto="Cargando el catálogo" />
  if (productos.error) return <FalloDeCarga error={productos.error} reintentar={productos.refetch} />

  const visibles = productos.data.filter((p) =>
    (!categoria || p.categoriaId === categoria) &&
    simplificar(`${p.nombre} ${p.descripcion} ${p.categoria} ${p.tecnicas.map((t) => t.nombre)}`).includes(simplificar(buscar.trim())))
  const grupos = categorias.filter((c) => visibles.some((p) => p.categoriaId === c.id))

  return (
    <div className="contenedor py-10">
      <title>Catálogo | SurPrint</title>
      <h1 className="text-4xl md:text-5xl">Catálogo</h1>
      <div className="my-7 grid gap-4 lg:grid-cols-[20rem_1fr] lg:items-center">
        <div className="relative">
          <Search className="absolute top-3.5 left-3.5 size-5 text-suave" aria-hidden />
          <input type="search" aria-label="Buscar productos" placeholder="Buscar taza, bordado, afiche" className="campo pl-11!"
            value={buscar} onChange={(e) => filtrar('buscar', e.target.value)} />
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 lg:mx-0 lg:flex-wrap lg:px-0">
          {[{ id: 0, nombre: 'Todo' }, ...categorias].map((c) => (
            <button key={c.id} type="button" aria-pressed={(categoria ?? 0) === c.id} onClick={() => filtrar('categoria', c.id ? String(c.id) : '')}
              className="min-h-11 shrink-0 rounded-lg border-[1.5px] border-linea px-4 font-medium aria-pressed:border-accion aria-pressed:bg-accion aria-pressed:text-sobre-accion">
              {c.nombre}
            </button>
          ))}
        </div>
      </div>
      {visibles.length === 0 ? (
        <Aviso titulo="No hay productos con ese filtro" accion={<Boton onClick={() => setFiltros({})}>Ver todo</Boton>}>
          Prueba con otra palabra u otra categoría.
        </Aviso>
      ) : grupos.map((c) => (
        <section key={c.id} className="mb-14">
          <h2 className="text-2xl">{c.nombre}</h2>
          <p className="mt-1 mb-5 text-suave">{c.descripcion}</p>
          <Rejilla productos={visibles.filter((p) => p.categoriaId === c.id)} />
        </section>
      ))}
    </div>
  )
}
