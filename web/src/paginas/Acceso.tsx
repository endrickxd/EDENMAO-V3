import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { z } from 'zod'
import { Mockup } from '../componentes/Mockup'
import { atributos, Boton, Campo } from '../componentes/ui'
import { api, repartirErrores } from '../lib/api'
import { useSesion } from '../lib/datos'
import type { Usuario } from '../lib/tipos'

export const reglaClave = z.string().min(8, 'Usa al menos 8 caracteres.').max(100, 'Usa 100 caracteres como máximo.')
  .regex(/[A-Za-zÁ-ú]/, 'Incluye al menos una letra.').regex(/\d/, 'Incluye al menos un número.')
export const reglaNombre = (que: string) => z.string().trim().min(1, `Escribe ${que}.`).max(50, 'Usa 50 caracteres como máximo.')

const entrada = z.object({
  nombre: z.string(), apellido: z.string(),
  email: z.string().min(1, 'Escribe tu correo.'), clave: z.string().min(1, 'Escribe tu contraseña.'),
})
const registro = z.object({
  nombre: reglaNombre('tu nombre'), apellido: reglaNombre('tu apellido'),
  email: z.email('Escribe un correo válido, por ejemplo nombre@correo.com.'), clave: reglaClave,
})
type Datos = z.infer<typeof registro>

export function Acceso({ modo }: { modo: 'entrar' | 'registro' }) {
  const nuevo = modo === 'registro'
  const { usuario, guardar } = useSesion()
  const { state } = useLocation()
  const navegar = useNavigate()
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Datos>({
    resolver: zodResolver(nuevo ? registro : entrada),
    defaultValues: { nombre: '', apellido: '', email: '', clave: '' },
  })

  const destino = (u: Usuario) => state?.volver ?? (u.rol === 'Administrador' ? '/admin' : '/catalogo')
  if (usuario && !isSubmitting) return <Navigate to={destino(usuario)} replace />

  const enviar = handleSubmit(async (datos) => {
    try {
      const u = await api<Usuario>(nuevo ? '/auth/registro' : '/auth/entrar', 'POST', datos)
      guardar(u)
      navegar(destino(u), { replace: true })
    } catch (e) {
      repartirErrores(e, setError, ['nombre', 'apellido', 'email', 'clave'])
    }
  })

  return (
    <div className="contenedor grid items-center gap-12 py-10 md:min-h-[70vh] md:grid-cols-2">
      <title>{`${nuevo ? 'Crear cuenta' : 'Entrar'} | SurPrint`}</title>
      <form onSubmit={enviar} noValidate className="mx-auto grid w-full max-w-md gap-5">
        <h1 className="mb-2 text-4xl">{nuevo ? 'Crea tu cuenta' : 'Entra a tu cuenta'}</h1>
        {nuevo && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Campo id="nombre" etiqueta="Nombre" error={errors.nombre?.message}>
              <input {...atributos('nombre', errors.nombre?.message)} autoComplete="given-name" {...register('nombre')} />
            </Campo>
            <Campo id="apellido" etiqueta="Apellido" error={errors.apellido?.message}>
              <input {...atributos('apellido', errors.apellido?.message)} autoComplete="family-name" {...register('apellido')} />
            </Campo>
          </div>
        )}
        <Campo id="email" etiqueta="Correo" error={errors.email?.message}>
          <input {...atributos('email', errors.email?.message)} type="email" autoComplete="email" {...register('email')} />
        </Campo>
        <Campo id="clave" etiqueta="Contraseña" error={errors.clave?.message} ayuda={nuevo ? '8 caracteres o más, con letras y números.' : undefined}>
          <input {...atributos('clave', errors.clave?.message)} type="password" autoComplete={nuevo ? 'new-password' : 'current-password'} {...register('clave')} />
        </Campo>
        <Boton type="submit" cargando={isSubmitting} className="text-lg">{nuevo ? 'Crear cuenta' : 'Entrar'}</Boton>
        <p className="text-suave">
          {nuevo ? '¿Ya tienes cuenta? ' : '¿Es tu primera vez? '}
          <Link to={nuevo ? '/entrar' : '/registro'} state={state} className="font-semibold text-enlace underline">{nuevo ? 'Entra aquí' : 'Crea una cuenta'}</Link>
        </p>
      </form>
      <div className="hidden rounded-2xl bg-amarillo p-10 md:block">
        <Mockup silueta="Camiseta" color="#2323D9" texto={nuevo ? 'Hola, equipo' : 'Qué bueno verte'} className="mx-auto w-full max-w-md" />
      </div>
    </div>
  )
}
