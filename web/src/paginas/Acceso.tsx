import { useQuery } from '@tanstack/react-query'
import { MessageCircle } from 'lucide-react'
import { Link, Navigate, useLocation } from 'react-router'
import { FormularioAcceso } from '../componentes/FormularioAcceso'
import { consultas, useSesion } from '../lib/datos'

const fotos: [string, string][] = [
  ['caricaturas', 'row-span-2'], ['taza', ''], ['aventura-negra', ''], ['navidad', ''], ['aventura-blanca', ''],
]

export function Acceso({ modo }: { modo: 'entrar' | 'registro' }) {
  const nuevo = modo === 'registro'
  const { usuario } = useSesion()
  const { state } = useLocation()
  const { data: tienda } = useQuery(consultas.tienda)
  if (usuario) return <Navigate to={state?.volver ?? (usuario.rol === 'Administrador' ? '/admin' : '/catalogo')} replace />

  return (
    <div className="contenedor grid items-stretch gap-10 py-6 lg:min-h-[44rem] lg:grid-cols-[1fr_1.15fr] lg:gap-16">
      <title>{`${nuevo ? 'Crear cuenta' : 'Entrar'} | SurPrint`}</title>
      <div className="mx-auto flex w-full max-w-md flex-col justify-center py-6">
        <h1 className="text-4xl md:text-5xl">{nuevo ? 'Crea tu cuenta' : 'Qué bueno verte'}</h1>
        <p className="mt-3 mb-8 text-lg text-suave">
          {nuevo ? 'Guarda tus diseños, sigue tus pedidos y deja reseñas.' : 'Entra para ver tus pedidos y seguir con tus diseños.'}
        </p>
        <FormularioAcceso nuevo={nuevo} />
        <p className="mt-6 text-lg">
          {nuevo ? '¿Ya tienes cuenta? ' : '¿Es tu primera vez? '}
          <Link to={nuevo ? '/entrar' : '/registro'} state={state} className="font-semibold text-enlace underline">{nuevo ? 'Entra aquí' : 'Crea una cuenta'}</Link>
        </p>
        {!nuevo && tienda && (
          <a href={tienda.enlaceWhatsapp} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-2 text-suave hover:text-tinta">
            <MessageCircle className="size-4" aria-hidden />¿No recuerdas tu contraseña? Escríbenos
          </a>
        )}
      </div>
      <aside className="hidden flex-col rounded-[2rem] bg-azul p-8 text-white lg:flex xl:p-10">
        <ul className="grid flex-1 grid-cols-3 grid-rows-2 gap-4" aria-label="Trabajos del taller">
          {fotos.map(([archivo, clase]) => (
            <li key={archivo} className={`relative overflow-hidden rounded-2xl bg-white ${clase}`}><img src={`/trabajos/${archivo}.webp`} alt="" className="absolute inset-0 size-full object-cover" /></li>
          ))}
        </ul>
        <p className="mt-8 text-4xl leading-tight font-extrabold tracking-tight">{nuevo ? 'Tu próximo diseño puede estar aquí' : 'Da vida a tus ideas'}</p>
        <p className="mt-3 text-lg">{nuevo ? 'Apruebas el boceto antes de que imprimamos.' : 'Camisetas, tazas y afiches hechos en Villa Jaragua.'}</p>
      </aside>
    </div>
  )
}
