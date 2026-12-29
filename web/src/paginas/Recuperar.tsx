import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { MailCheck } from 'lucide-react'
import { motion } from 'motion/react'
import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'
import { CampoClave, RequisitosDeClave } from '../componentes/CampoClave'
import { atributos, Aviso, Boton, BotonEnlace, Campo } from '../componentes/ui'
import { api, ErrorApi, repartirErrores } from '../lib/api'
import { consultas, useSesion } from '../lib/datos'
import { reglaClave, reglaEmail } from '../lib/reglas'

const Hoja = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <div className="contenedor flex min-h-[65dvh] items-center justify-center py-10">
    <title>{`${titulo} | SurPrint`}</title>
    <div className="w-full max-w-md">{children}</div>
  </div>
)

const Fallo = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="rounded-xl bg-peligro/10 px-4 py-3 font-medium text-peligro">{children}</p>
)

const pedido = z.object({ email: reglaEmail })

export function Recuperar() {
  const { state } = useLocation()
  const { data: tienda } = useQuery(consultas.tienda)
  const [enviado, setEnviado] = useState('')
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof pedido>>({
    resolver: zodResolver(pedido), defaultValues: { email: state?.email ?? '' },
  })

  const enviar = handleSubmit(async (datos) => {
    try {
      await api('/auth/recuperar', 'POST', datos)
      setEnviado(datos.email)
    } catch (e) {
      if (e instanceof ErrorApi && Object.keys(e.campos).length === 0) setError('root', { message: e.message })
      else repartirErrores(e, setError, ['email'])
    }
  })

  const ayuda = tienda && (
    <p className="mt-6 text-suave">¿No te llega? <a href={tienda.enlaceWhatsapp} target="_blank" rel="noreferrer" className="font-semibold text-enlace underline">Escríbenos por WhatsApp</a></p>
  )

  if (enviado)
    return (
      <Hoja titulo="Revisa tu correo">
        <div role="status">
          <motion.span initial={{ scale: 0.4, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}
            className="mb-6 grid size-16 place-items-center rounded-full bg-accion text-sobre-accion"><MailCheck className="size-8" aria-hidden /></motion.span>
          <h1 className="text-4xl md:text-5xl">Revisa tu correo</h1>
          <p className="mt-4 text-lg text-suave">
            Si hay una cuenta con <strong className="break-all text-tinta">{enviado}</strong>, le enviamos un enlace para elegir una contraseña nueva. Vence en 30 minutos.
          </p>
          <p className="mt-3 text-lg text-suave">Mira también en la carpeta de spam.</p>
        </div>
        <div className="mt-7 flex flex-wrap gap-3">
          <BotonEnlace to="/entrar">Volver a entrar</BotonEnlace>
          <Boton variante="borde" onClick={() => setEnviado('')}>Usar otro correo</Boton>
        </div>
        {ayuda}
      </Hoja>
    )

  return (
    <Hoja titulo="Recuperar contraseña">
      <h1 className="text-4xl md:text-5xl">Recupera tu contraseña</h1>
      <p className="mt-3 mb-8 text-lg text-suave">Escribe el correo de tu cuenta y te enviamos un enlace para elegir una nueva.</p>
      <form onSubmit={enviar} noValidate className="grid gap-5">
        {errors.root && <Fallo>{errors.root.message}</Fallo>}
        <Campo id="email" etiqueta="Correo" error={errors.email?.message}>
          <input {...atributos('email', errors.email?.message)} type="email" autoComplete="email" placeholder="nombre@correo.com" maxLength={150} {...register('email')} />
        </Campo>
        <Boton type="submit" cargando={isSubmitting} className="text-lg">Enviar enlace</Boton>
      </form>
      <p className="mt-6 text-lg"><Link to="/entrar" className="font-semibold text-enlace underline">Volver a entrar</Link></p>
      {ayuda}
    </Hoja>
  )
}

const cambio = z.object({ claveNueva: reglaClave, repetida: z.string() })
  .refine((d) => d.claveNueva === d.repetida, { path: ['repetida'], message: 'Las contraseñas no son iguales.' })

export function Restablecer() {
  const { hash } = useLocation()
  const navegar = useNavigate()
  const { guardar } = useSesion()
  const { register, handleSubmit, setError, watch, formState: { errors, isSubmitting } } = useForm<z.infer<typeof cambio>>({
    resolver: zodResolver(cambio), defaultValues: { claveNueva: '', repetida: '' },
  })
  const token = hash.slice(1)
  if (!token)
    return (
      <Aviso titulo="Este enlace está incompleto" accion={<BotonEnlace to="/recuperar">Pedir otro enlace</BotonEnlace>}>
        Ábrelo desde el correo que te enviamos o pide uno nuevo.
      </Aviso>
    )

  const enviar = handleSubmit(async ({ claveNueva }) => {
    try {
      await api('/auth/restablecer', 'POST', { token, claveNueva })
      guardar(null)
      toast.success('Contraseña cambiada. Ya puedes entrar.')
      navegar('/entrar', { replace: true })
    } catch (e) {
      if (e instanceof ErrorApi && !e.campos.ClaveNueva) setError('root', { message: e.message })
      else repartirErrores(e, setError, ['claveNueva'])
    }
  })

  return (
    <Hoja titulo="Contraseña nueva">
      <h1 className="text-4xl md:text-5xl">Elige una contraseña nueva</h1>
      <p className="mt-3 mb-8 text-lg text-suave">Al guardarla se cierran las sesiones abiertas en otros equipos.</p>
      <form onSubmit={enviar} noValidate className="grid gap-5">
        {errors.root && <Fallo>{errors.root.message} <Link to="/recuperar" className="underline">Pedir otro enlace</Link></Fallo>}
        <CampoClave id="claveNueva" etiqueta="Contraseña nueva" nueva error={errors.claveNueva?.message} registro={register('claveNueva')} />
        <RequisitosDeClave clave={watch('claveNueva')} />
        <CampoClave id="repetida" etiqueta="Repite la contraseña" nueva error={errors.repetida?.message} registro={register('repetida')} />
        <Boton type="submit" cargando={isSubmitting} className="text-lg">Guardar contraseña</Boton>
      </form>
    </Hoja>
  )
}
