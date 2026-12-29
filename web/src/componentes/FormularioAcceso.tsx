import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { api, ErrorApi, repartirErrores } from '../lib/api'
import { useSesion } from '../lib/datos'
import { reglaClave, reglaNombre } from '../lib/reglas'
import type { Usuario } from '../lib/tipos'
import { atributos, Boton, Campo, Dialogo } from './ui'

const entrada = z.object({
  nombre: z.string(), apellido: z.string(),
  email: z.string().trim().pipe(z.email('Escribe un correo válido, por ejemplo nombre@correo.com.')),
  clave: z.string().min(1, 'Escribe tu contraseña.'),
})
const registro = entrada.extend({ nombre: reglaNombre('tu nombre'), apellido: reglaNombre('tu apellido'), clave: reglaClave })
type Datos = z.infer<typeof registro>

const requisitos: [string, (c: string) => boolean][] = [
  ['8 caracteres', (c) => c.length >= 8], ['Una letra', (c) => /[A-Za-zÁ-ú]/.test(c)], ['Un número', (c) => /\d/.test(c)],
]

export function FormularioAcceso({ nuevo, listo }: { nuevo: boolean; listo?: (u: Usuario) => void }) {
  const { guardar } = useSesion()
  const [visible, setVisible] = useState(false)
  const { register, handleSubmit, setError, watch, formState: { errors, isSubmitting } } = useForm<Datos>({
    resolver: zodResolver(nuevo ? registro : entrada),
    defaultValues: { nombre: '', apellido: '', email: '', clave: '' },
  })
  const clave = watch('clave')

  const enviar = handleSubmit(async (datos) => {
    try {
      const u = await api<Usuario>(nuevo ? '/auth/registro' : '/auth/entrar', 'POST', datos)
      guardar(u)
      listo?.(u)
    } catch (e) {
      if (e instanceof ErrorApi && Object.keys(e.campos).length === 0) setError('root', { message: e.message })
      else repartirErrores(e, setError, ['nombre', 'apellido', 'email', 'clave'])
    }
  })

  return (
    <form onSubmit={enviar} noValidate className="grid gap-5">
      {errors.root && <p role="alert" className="rounded-xl bg-peligro/10 px-4 py-3 font-medium text-peligro">{errors.root.message}</p>}
      {nuevo && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo id="nombre" etiqueta="Nombre" error={errors.nombre?.message}>
            <input {...atributos('nombre', errors.nombre?.message)} autoComplete="given-name" maxLength={50} {...register('nombre')} />
          </Campo>
          <Campo id="apellido" etiqueta="Apellido" error={errors.apellido?.message}>
            <input {...atributos('apellido', errors.apellido?.message)} autoComplete="family-name" maxLength={50} {...register('apellido')} />
          </Campo>
        </div>
      )}
      <Campo id="email" etiqueta="Correo" error={errors.email?.message}>
        <input {...atributos('email', errors.email?.message)} type="email" autoComplete="email" placeholder="nombre@correo.com" maxLength={150} {...register('email')} />
      </Campo>
      <Campo id="clave" etiqueta="Contraseña" error={errors.clave?.message}>
        <div className="relative">
          <input {...atributos('clave', errors.clave?.message)} className="campo pr-12!" type={visible ? 'text' : 'password'} maxLength={100}
            autoComplete={nuevo ? 'new-password' : 'current-password'} {...register('clave')} />
          <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Ocultar la clave' : 'Mostrar la clave'}
            className="absolute inset-y-0 right-0 grid w-12 place-items-center text-suave hover:text-tinta">
            {visible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        </div>
      </Campo>
      {nuevo && (
        <ul className="-mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {requisitos.map(([texto, cumple]) => (
            <li key={texto} className={`flex items-center gap-1.5 ${cumple(clave) ? 'font-semibold text-exito' : 'text-suave'}`}>
              <Check className={`size-4 ${cumple(clave) ? '' : 'opacity-40'}`} aria-hidden />{texto}
            </li>
          ))}
        </ul>
      )}
      <Boton type="submit" cargando={isSubmitting} className="text-lg">{nuevo ? 'Crear cuenta' : 'Entrar'}</Boton>
    </form>
  )
}

export function DialogoAcceso({ abierto, cerrar, listo, motivo }:
  { abierto: boolean; cerrar: () => void; listo?: (u: Usuario) => void; motivo: string }) {
  const [nuevo, setNuevo] = useState(false)
  return (
    <Dialogo abierto={abierto} cerrar={cerrar} titulo={nuevo ? 'Crea tu cuenta' : 'Entra a tu cuenta'} ancho="w-[min(30rem,calc(100%-1.5rem))]">
      <p className="-mt-2 mb-5 text-suave">{motivo}</p>
      <FormularioAcceso key={String(nuevo)} nuevo={nuevo} listo={listo ?? cerrar} />
      <p className="mt-5 text-suave">
        {nuevo ? '¿Ya tienes cuenta? ' : '¿Es tu primera vez? '}
        <button type="button" onClick={() => setNuevo(!nuevo)} className="font-semibold text-enlace underline">{nuevo ? 'Entra aquí' : 'Crea una cuenta'}</button>
      </p>
    </Dialogo>
  )
}
