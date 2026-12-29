import { zodResolver } from '@hookform/resolvers/zod'
import { Camera } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { atributos, Avatar, Boton, Campo, claseBoton } from '../componentes/ui'
import { api, avisar, repartirErrores, subirImagen } from '../lib/api'
import { useSesion } from '../lib/datos'
import { generos, type Usuario } from '../lib/tipos'
import { reglaClave, reglaNombre } from './Acceso'
import { reglaTelefono } from './Carrito'

const esquema = z.object({
  nombre: reglaNombre('tu nombre'),
  apellido: reglaNombre('tu apellido'),
  telefono: z.union([z.literal(''), reglaTelefono]),
  direccion: z.string().max(200, 'Usa 200 caracteres como máximo.'),
  genero: z.string(),
})
const esquemaClave = z.object({ claveActual: z.string().min(1, 'Escribe tu contraseña actual.'), claveNueva: reglaClave })

export function Perfil() {
  const { usuario, actualizar } = useSesion()
  if (!usuario) return null
  return (
    <div className="contenedor max-w-4xl! py-10">
      <title>Mi perfil | SurPrint</title>
      <h1 className="mb-8 text-4xl">Mi perfil</h1>
      <div className="grid gap-8 md:grid-cols-[14rem_1fr]">
        <Foto usuario={usuario} actualizar={actualizar} />
        <div className="grid gap-12">
          <Datos usuario={usuario} actualizar={actualizar} />
          <Clave />
        </div>
      </div>
    </div>
  )
}

interface Props { usuario: Usuario; actualizar: (u: Usuario) => void }

function Foto({ usuario, actualizar }: Props) {
  const [ocupado, setOcupado] = useState(false)
  const cambiar = async (accion: () => Promise<Usuario>, mensaje: string) => {
    setOcupado(true)
    try {
      actualizar(await accion())
      toast.success(mensaje)
    } catch (e) {
      avisar(e)
    } finally {
      setOcupado(false)
    }
  }
  return (
    <div className="flex flex-col items-center gap-3 self-start text-center">
      <Avatar foto={usuario.fotoUrl} nombre={`Foto de ${usuario.nombre}`} className={`size-40 ${ocupado ? 'animate-pulse' : ''}`} />
      <p className="text-lg font-bold">{usuario.nombre} {usuario.apellido}</p>
      <label className={`${claseBoton('borde')} cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-enlace`}>
        <Camera className="size-5" aria-hidden />{usuario.fotoUrl ? 'Cambiar foto' : 'Subir foto'}
        <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={ocupado}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) cambiar(async () => subirImagen<Usuario>('/perfil/foto', f), 'Foto actualizada') }} />
      </label>
      {usuario.fotoUrl && <Boton variante="peligro" disabled={ocupado} onClick={() => cambiar(() => api('/perfil/foto', 'DELETE'), 'Foto eliminada')}>Quitar foto</Boton>}
    </div>
  )
}

function Datos({ usuario, actualizar }: Props) {
  const { register, handleSubmit, setError, reset, formState: { errors, isSubmitting, isDirty } } = useForm<z.infer<typeof esquema>>({
    resolver: zodResolver(esquema),
    defaultValues: {
      nombre: usuario.nombre, apellido: usuario.apellido, telefono: usuario.telefono ?? '',
      direccion: usuario.direccion ?? '', genero: usuario.genero ?? '',
    },
  })
  const enviar = handleSubmit(async (datos) => {
    try {
      actualizar(await api<Usuario>('/perfil', 'PUT', { ...datos, genero: datos.genero || null }))
      reset(datos)
      toast.success('Cambios guardados')
    } catch (e) {
      repartirErrores(e, setError, ['nombre', 'apellido', 'telefono', 'direccion', 'genero'])
    }
  })
  return (
    <form onSubmit={enviar} noValidate className="grid gap-5 sm:grid-cols-2">
      <Campo id="nombre" etiqueta="Nombre" error={errors.nombre?.message}><input {...atributos('nombre', errors.nombre?.message)} autoComplete="given-name" {...register('nombre')} /></Campo>
      <Campo id="apellido" etiqueta="Apellido" error={errors.apellido?.message}><input {...atributos('apellido', errors.apellido?.message)} autoComplete="family-name" {...register('apellido')} /></Campo>
      <Campo id="correo" etiqueta="Correo" ayuda="Es tu usuario para entrar y no se puede cambiar aquí."><input {...atributos('correo')} value={usuario.email} readOnly /></Campo>
      <Campo id="telefono" etiqueta="Teléfono" error={errors.telefono?.message}><input {...atributos('telefono', errors.telefono?.message)} type="tel" autoComplete="tel" {...register('telefono')} /></Campo>
      <Campo id="direccion" etiqueta="Dirección" error={errors.direccion?.message} className="sm:col-span-2"><input {...atributos('direccion', errors.direccion?.message)} autoComplete="street-address" {...register('direccion')} /></Campo>
      <Campo id="genero" etiqueta="Género (opcional)" error={errors.genero?.message}>
        <select {...atributos('genero', errors.genero?.message)} {...register('genero')}>
          <option value="">Sin indicar</option>
          {Object.entries(generos).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
        </select>
      </Campo>
      <Boton type="submit" cargando={isSubmitting} disabled={!isDirty} className="sm:col-span-2 sm:justify-self-start">Guardar cambios</Boton>
    </form>
  )
}

function Clave() {
  const { register, handleSubmit, setError, reset, formState: { errors, isSubmitting } } = useForm<z.infer<typeof esquemaClave>>({
    resolver: zodResolver(esquemaClave), defaultValues: { claveActual: '', claveNueva: '' },
  })
  const enviar = handleSubmit(async (datos) => {
    try {
      await api('/perfil/clave', 'PUT', datos)
      reset()
      toast.success('Contraseña cambiada. Cerramos tus otras sesiones.')
    } catch (e) {
      repartirErrores(e, setError, ['claveActual', 'claveNueva'])
    }
  })
  return (
    <form onSubmit={enviar} noValidate className="grid gap-5 border-t border-linea pt-8 sm:grid-cols-2">
      <h2 className="text-2xl sm:col-span-2">Contraseña</h2>
      <Campo id="claveActual" etiqueta="Contraseña actual" error={errors.claveActual?.message}><input {...atributos('claveActual', errors.claveActual?.message)} type="password" autoComplete="current-password" {...register('claveActual')} /></Campo>
      <Campo id="claveNueva" etiqueta="Contraseña nueva" error={errors.claveNueva?.message} ayuda="8 caracteres o más, con letras y números."><input {...atributos('claveNueva', errors.claveNueva?.message)} type="password" autoComplete="new-password" {...register('claveNueva')} /></Campo>
      <Boton type="submit" variante="borde" cargando={isSubmitting} className="sm:col-span-2 sm:justify-self-start">Cambiar contraseña</Boton>
    </form>
  )
}
