import { LoaderCircle, UserRound } from 'lucide-react'
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { estados, type Estado } from '../lib/tipos'

const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 text-center font-semibold transition active:translate-y-px disabled:opacity-55'
const variantes = {
  principal: 'bg-accion text-sobre-accion hover:brightness-110',
  borde: 'border-[1.5px] border-tinta/25 hover:border-tinta',
  whatsapp: 'bg-[#0b6b3a] text-white hover:brightness-110',
  peligro: 'text-peligro hover:bg-peligro/10',
}
type Variante = keyof typeof variantes

export const claseBoton = (variante: Variante = 'principal', extra = '') => `${base} ${variantes[variante]} ${extra}`

export function Boton({ variante, cargando, className, children, disabled, ...resto }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; cargando?: boolean }) {
  return (
    <button type="button" className={claseBoton(variante, className)} disabled={disabled || cargando} aria-busy={cargando} {...resto}>
      {cargando && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  )
}

export const BotonEnlace = ({ variante, className, ...resto }: LinkProps & { variante?: Variante; className?: string }) => (
  <Link className={claseBoton(variante, className)} {...resto} />
)

export function Campo({ id, etiqueta, error, ayuda, children, className }:
  { id: string; etiqueta: string; error?: string; ayuda?: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{etiqueta}</label>
      {children}
      {error ? <p id={`${id}-nota`} role="alert" className="mt-1.5 text-sm text-peligro">{error}</p>
        : ayuda && <p id={`${id}-nota`} className="mt-1.5 text-sm text-suave">{ayuda}</p>}
    </div>
  )
}

/** Atributos que conectan un campo con su etiqueta y su mensaje de error. */
export const atributos = (id: string, error?: string) => ({
  id, className: 'campo', 'aria-invalid': !!error, 'aria-describedby': `${id}-nota`,
})

export function Avatar({ foto, nombre, className = 'size-10' }: { foto: string | null; nombre: string; className?: string }) {
  return foto
    ? <img src={foto} alt={nombre} className={`${className} shrink-0 rounded-full object-cover`} />
    : <span className={`${className} grid shrink-0 place-items-center rounded-full bg-linea text-tinta`}><UserRound className="size-1/2" aria-label={nombre} /></span>
}

const tintas: Record<Estado, string> = {
  Recibido: 'bg-linea text-tinta',
  EnDiseno: 'bg-azul text-white',
  EsperandoAprobacion: 'bg-amarillo text-marino',
  EnProduccion: 'bg-[#c70f6a] text-white',
  Listo: 'bg-[#0b6b3a] text-white',
  Entregado: 'border border-current text-exito',
  Cancelado: 'border border-current text-peligro',
}
export const Etiqueta = ({ estado }: { estado: Estado }) => (
  <span className={`inline-block rounded px-2 py-0.5 text-sm font-semibold whitespace-nowrap ${tintas[estado]}`}>{estados[estado].nombre}</span>
)

export const Cargando = ({ texto = 'Cargando' }: { texto?: string }) => (
  <div role="status" className="grid min-h-[40vh] place-items-center text-suave">
    <span className="flex items-center gap-3"><LoaderCircle className="size-5 animate-spin" aria-hidden />{texto}</span>
  </div>
)

export function Aviso({ titulo, children, accion }: { titulo: string; children?: ReactNode; accion?: ReactNode }) {
  return (
    <div className="mx-auto grid min-h-[45vh] max-w-md place-content-center justify-items-center gap-4 text-center">
      <img src="/logo.svg" alt="" className="size-16" />
      <h2 className="text-2xl">{titulo}</h2>
      {children && <p className="text-suave">{children}</p>}
      {accion}
    </div>
  )
}

export const FalloDeCarga = ({ error, reintentar }: { error: Error; reintentar: () => void }) => (
  <Aviso titulo="No pudimos cargar esto" accion={<Boton onClick={reintentar}>Reintentar</Boton>}>{error.message}</Aviso>
)

export function Dialogo({ abierto, cerrar, titulo, children }:
  { abierto: boolean; cerrar: () => void; titulo: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (abierto) ref.current?.showModal()
    else ref.current?.close()
  }, [abierto])
  return (
    <dialog
      ref={ref} onClose={cerrar} aria-label={titulo}
      onClick={(e) => e.target === ref.current && cerrar()}
      className="m-auto max-h-[90dvh] w-[min(38rem,calc(100%-1.5rem))] rounded-2xl bg-hoja p-0 text-tinta backdrop:bg-marino/70"
    >
      {abierto && <div className="p-5 sm:p-7"><h2 className="mb-5 text-2xl">{titulo}</h2>{children}</div>}
    </dialog>
  )
}
