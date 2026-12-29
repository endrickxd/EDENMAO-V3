import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ImagePlus, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Mockup } from '../../componentes/Mockup'
import { atributos, Boton, Campo, Cargando, Dialogo, FalloDeCarga } from '../../componentes/ui'
import { api, avisar, repartirErrores, subirImagen } from '../../lib/api'
import { consultas } from '../../lib/datos'
import { dinero, nombreColor } from '../../lib/formato'
import { siluetas, type Categoria, type Producto, type Silueta, type Tecnica } from '../../lib/tipos'

const esquema = z.object({
  nombre: z.string().trim().min(1, 'Escribe el nombre.').max(80, 'Usa 80 caracteres como máximo.'),
  descripcion: z.string().trim().min(1, 'Escribe la descripción.').max(300, 'Usa 300 caracteres como máximo.'),
  precio: z.number('Escribe el precio.').min(1, 'El precio debe ser mayor que 0.').max(1_000_000, 'El precio es demasiado alto.'),
  stock: z.number('Escribe el stock.').int('Usa un número entero.').min(0, 'El stock no puede ser negativo.').max(100_000, 'El stock es demasiado alto.'),
  categoriaId: z.number('Elige una categoría.').min(1, 'Elige una categoría.'),
  silueta: z.string(),
  medidas: z.string(),
})

export default function AdminProductos() {
  const { data, isPending, error, refetch } = useQuery(consultas.productos)
  const { data: categorias } = useQuery(consultas.categorias)
  const cliente = useQueryClient()
  const [editando, setEditando] = useState<Producto | 'nuevo' | null>(null)
  const [borrando, setBorrando] = useState<Producto | null>(null)
  if (isPending) return <Cargando texto="Cargando productos" />
  if (error) return <FalloDeCarga error={error} reintentar={refetch} />

  const refrescar = () => ['productos', 'categorias', 'resumen'].forEach((k) => cliente.invalidateQueries({ queryKey: [k] }))
  const borrar = async () => {
    try {
      await api(`/admin/productos/${borrando!.id}`, 'DELETE')
      toast.success('Producto eliminado')
      refrescar()
    } catch (e) {
      avisar(e)
    }
    setBorrando(null)
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl">Productos</h1>
        <Boton onClick={() => setEditando('nuevo')}><Plus className="size-5" aria-hidden />Añadir producto</Boton>
      </div>
      <ul className="divide-y divide-linea rounded-xl bg-hoja">
        {data.map((p) => (
          <li key={p.id} className="flex items-center gap-4 p-3 sm:p-4">
            {p.imagenUrl ? <img src={p.imagenUrl} alt="" className="size-14 rounded-lg object-cover" /> : <Mockup silueta={p.silueta} color={p.colores[0]} className="size-14 shrink-0 rounded-lg bg-linea/70 p-1" />}
            <div className="min-w-0 flex-1">
              <strong className="block">{p.nombre}</strong>
              <span className="text-sm text-suave">{p.categoria}, {dinero(p.precio)}, <span className={p.stock <= 10 ? 'font-semibold text-peligro' : ''}>{p.stock} en stock</span></span>
            </div>
            <button type="button" aria-label={`Editar ${p.nombre}`} onClick={() => setEditando(p)} className="grid size-11 place-items-center rounded-lg hover:bg-linea/60"><Pencil className="size-5" /></button>
            <button type="button" aria-label={`Eliminar ${p.nombre}`} onClick={() => setBorrando(p)} className="grid size-11 place-items-center rounded-lg text-peligro hover:bg-peligro/10"><Trash2 className="size-5" /></button>
          </li>
        ))}
      </ul>
      <Dialogo abierto={editando !== null} cerrar={() => setEditando(null)} titulo={editando === 'nuevo' ? 'Añadir producto' : 'Editar producto'}>
        {/* El select necesita sus opciones al montarse para mostrar la categoría actual. */}
        {categorias && <Formulario categorias={categorias} producto={editando === 'nuevo' ? null : editando} listo={() => { setEditando(null); refrescar() }} />}
      </Dialogo>
      <Dialogo abierto={borrando !== null} cerrar={() => setBorrando(null)} titulo={`¿Eliminar ${borrando?.nombre}?`}>
        <p className="mb-5">Sale del catálogo. Los pedidos que ya lo incluyen no cambian.</p>
        <div className="flex flex-wrap gap-3"><Boton onClick={borrar}>Eliminar producto</Boton><Boton variante="borde" onClick={() => setBorrando(null)}>Conservar</Boton></div>
      </Dialogo>
    </>
  )
}

function Formulario({ producto: p, categorias, listo }: { producto: Producto | null; categorias: Categoria[]; listo: () => void }) {
  const { data: tecnicas = [] } = useQuery({ queryKey: ['tecnicas'], queryFn: () => api<Tecnica[]>('/admin/tecnicas') })
  const [colores, setColores] = useState(p?.colores ?? ['#FFFFFF'])
  const [nuevoColor, setNuevoColor] = useState('#2323d9')
  const [elegidas, setElegidas] = useState(p?.tecnicas.map((t) => t.id) ?? [])
  const [imagen, setImagen] = useState(p?.imagenUrl ?? null)
  const { register, handleSubmit, setError, watch, formState: { errors, isSubmitting } } = useForm<z.infer<typeof esquema>>({
    resolver: zodResolver(esquema),
    defaultValues: {
      nombre: p?.nombre ?? '', descripcion: p?.descripcion ?? '', precio: p?.precio, stock: p?.stock ?? 0,
      categoriaId: p?.categoriaId ?? 0, silueta: p?.silueta ?? 'Camiseta', medidas: p?.medidas.join(', ') ?? '',
    },
  })

  const enviar = handleSubmit(async (d) => {
    try {
      await api(`/admin/productos${p ? `/${p.id}` : ''}`, p ? 'PUT' : 'POST', {
        ...d, medidas: [...new Set(d.medidas.split(',').map((m) => m.trim()).filter(Boolean))], colores, imagenUrl: imagen, tecnicaIds: elegidas,
      })
      toast.success(p ? 'Cambios guardados' : 'Producto añadido')
      listo()
    } catch (e) {
      repartirErrores(e, setError, ['nombre', 'descripcion', 'precio', 'stock', 'medidas'])
    }
  })
  const subir = async (archivo?: File) => {
    if (!archivo) return
    try {
      setImagen((await subirImagen<{ url: string }>('/imagenes', archivo)).url)
    } catch (e) {
      avisar(e)
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="grid gap-5 sm:grid-cols-2">
      <Campo id="nombre" etiqueta="Nombre" error={errors.nombre?.message} className="sm:col-span-2"><input {...atributos('nombre', errors.nombre?.message)} {...register('nombre')} /></Campo>
      <Campo id="descripcion" etiqueta="Descripción" error={errors.descripcion?.message} className="sm:col-span-2"><textarea {...atributos('descripcion', errors.descripcion?.message)} rows={2} {...register('descripcion')} /></Campo>
      <Campo id="precio" etiqueta="Precio (RD$)" error={errors.precio?.message}><input {...atributos('precio', errors.precio?.message)} type="number" min="1" step="0.01" {...register('precio', { valueAsNumber: true })} /></Campo>
      <Campo id="stock" etiqueta="Stock" error={errors.stock?.message}><input {...atributos('stock', errors.stock?.message)} type="number" min="0" {...register('stock', { valueAsNumber: true })} /></Campo>
      <Campo id="categoriaId" etiqueta="Categoría" error={errors.categoriaId?.message}>
        <select {...atributos('categoriaId', errors.categoriaId?.message)} {...register('categoriaId', { valueAsNumber: true })}>
          <option value={0}>Elegir</option>{categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
      </Campo>
      <Campo id="silueta" etiqueta="Dibujo de vista previa">
        <div className="flex items-center gap-2">
          <select {...atributos('silueta')} {...register('silueta')}>{Object.entries(siluetas).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
          <Mockup silueta={watch('silueta') as Silueta} color={colores[0]} className="size-12 shrink-0" />
        </div>
      </Campo>
      <Campo id="medidas" etiqueta="Medidas" error={errors.medidas?.message} ayuda="Separadas por coma. Vacío si es de medida única." className="sm:col-span-2"><input {...atributos('medidas', errors.medidas?.message)} placeholder="S, M, L, XL" {...register('medidas')} /></Campo>
      <fieldset className="sm:col-span-2">
        <legend className="mb-1.5 font-semibold">Colores</legend>
        <div className="flex flex-wrap items-center gap-2">
          {colores.map((c) => (
            <button key={c} type="button" disabled={colores.length === 1} aria-label={`Quitar ${nombreColor(c)}`} onClick={() => setColores(colores.filter((x) => x !== c))}
              className="flex min-h-11 items-center gap-2 rounded-lg border border-linea px-2.5">
              <span className="size-6 rounded-full border border-tinta/30" style={{ background: c }} />{colores.length > 1 && <X className="size-4" />}
            </button>
          ))}
          <input type="color" aria-label="Color nuevo" value={nuevoColor} onChange={(e) => setNuevoColor(e.target.value)} className="size-11 cursor-pointer" />
          <Boton variante="borde" disabled={colores.length >= 12 || colores.includes(nuevoColor.toUpperCase())} onClick={() => setColores([...colores, nuevoColor.toUpperCase()])}>Añadir color</Boton>
        </div>
      </fieldset>
      <fieldset className="sm:col-span-2">
        <legend className="mb-1.5 font-semibold">Técnicas</legend>
        <div className="grid sm:grid-cols-2">
          {tecnicas.map((t) => (
            <label key={t.id} className="flex min-h-11 cursor-pointer items-center gap-2.5">
              <input type="checkbox" className="size-5 accent-azul" checked={elegidas.includes(t.id)} onChange={(e) => setElegidas(e.target.checked ? [...elegidas, t.id] : elegidas.filter((x) => x !== t.id))} />
              {t.nombre} (+ {dinero(t.precio)})
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        {imagen && <img src={imagen} alt="Foto del producto" className="size-16 rounded-lg object-cover" />}
        <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border-[1.5px] border-tinta/25 px-4 font-semibold hover:border-tinta has-focus-visible:outline-3 has-focus-visible:outline-enlace">
          <ImagePlus className="size-5" aria-hidden />{imagen ? 'Cambiar foto' : 'Subir foto (opcional)'}
          <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => subir(e.target.files?.[0])} />
        </label>
        {imagen && <Boton variante="peligro" onClick={() => setImagen(null)}>Quitar foto</Boton>}
      </div>
      <Boton type="submit" cargando={isSubmitting} className="sm:col-span-2">{p ? 'Guardar cambios' : 'Añadir producto'}</Boton>
    </form>
  )
}
