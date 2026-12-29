import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { atributos, Boton, Campo, Cargando, Dialogo, FalloDeCarga } from '../../componentes/ui'
import { api, avisar, repartirErrores } from '../../lib/api'
import { consultas } from '../../lib/datos'
import type { Categoria } from '../../lib/tipos'

const esquema = z.object({
  nombre: z.string().trim().min(1, 'Escribe el nombre.').max(50, 'Usa 50 caracteres como máximo.'),
  descripcion: z.string().trim().min(1, 'Escribe la descripción.').max(200, 'Usa 200 caracteres como máximo.'),
})

export default function AdminCategorias() {
  const { data, isPending, error, refetch } = useQuery(consultas.categorias)
  const cliente = useQueryClient()
  const [editando, setEditando] = useState<Categoria | 'nueva' | null>(null)
  if (isPending) return <Cargando texto="Cargando categorías" />
  if (error) return <FalloDeCarga error={error} reintentar={refetch} />
  const refrescar = () => ['categorias', 'productos'].forEach((k) => cliente.invalidateQueries({ queryKey: [k] }))

  const borrar = async (c: Categoria) => {
    try {
      await api(`/admin/categorias/${c.id}`, 'DELETE')
      toast.success('Categoría eliminada')
      refrescar()
    } catch (e) {
      avisar(e)
    }
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl">Categorías</h1>
        <Boton onClick={() => setEditando('nueva')}><Plus className="size-5" aria-hidden />Añadir categoría</Boton>
      </div>
      <ul className="divide-y divide-linea rounded-xl bg-hoja">
        {data.map((c) => (
          <li key={c.id} className="flex items-center gap-3 p-4">
            <div className="min-w-0 flex-1"><strong>{c.nombre}</strong><p className="text-sm text-suave">{c.descripcion} {c.cantidadProductos} {c.cantidadProductos === 1 ? 'producto' : 'productos'}.</p></div>
            <button type="button" aria-label={`Editar ${c.nombre}`} onClick={() => setEditando(c)} className="grid size-11 place-items-center rounded-lg hover:bg-linea/60"><Pencil className="size-5" /></button>
            {/* Solo se puede borrar vacía, así que no hace falta confirmar. */}
            <button type="button" aria-label={`Eliminar ${c.nombre}`} title={c.cantidadProductos ? 'Mueve antes sus productos' : undefined} disabled={c.cantidadProductos > 0} onClick={() => borrar(c)} className="grid size-11 place-items-center rounded-lg text-peligro hover:bg-peligro/10 disabled:opacity-35"><Trash2 className="size-5" /></button>
          </li>
        ))}
      </ul>
      <Dialogo abierto={editando !== null} cerrar={() => setEditando(null)} titulo={editando === 'nueva' ? 'Añadir categoría' : 'Editar categoría'}>
        <Formulario categoria={editando === 'nueva' ? null : editando} listo={() => { setEditando(null); refrescar() }} />
      </Dialogo>
    </>
  )
}

function Formulario({ categoria: c, listo }: { categoria: Categoria | null; listo: () => void }) {
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof esquema>>({
    resolver: zodResolver(esquema), defaultValues: { nombre: c?.nombre ?? '', descripcion: c?.descripcion ?? '' },
  })
  const enviar = handleSubmit(async (datos) => {
    try {
      await api(`/admin/categorias${c ? `/${c.id}` : ''}`, c ? 'PUT' : 'POST', datos)
      toast.success(c ? 'Cambios guardados' : 'Categoría añadida')
      listo()
    } catch (e) {
      repartirErrores(e, setError, ['nombre', 'descripcion'])
    }
  })
  return (
    <form onSubmit={enviar} noValidate className="grid gap-5">
      <Campo id="nombre" etiqueta="Nombre" error={errors.nombre?.message}><input {...atributos('nombre', errors.nombre?.message)} {...register('nombre')} /></Campo>
      <Campo id="descripcion" etiqueta="Descripción" error={errors.descripcion?.message}><input {...atributos('descripcion', errors.descripcion?.message)} {...register('descripcion')} /></Campo>
      <Boton type="submit" cargando={isSubmitting}>{c ? 'Guardar cambios' : 'Añadir categoría'}</Boton>
    </form>
  )
}
