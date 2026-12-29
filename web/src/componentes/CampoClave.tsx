import { Check, Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import type { UseFormRegisterReturn } from 'react-hook-form'
import { atributos, Campo } from './ui'

const requisitos: [string, (c: string) => boolean][] = [
  ['8 caracteres', (c) => c.length >= 8], ['Una letra', (c) => /[A-Za-zÁ-ú]/.test(c)], ['Un número', (c) => /\d/.test(c)],
]

export function CampoClave({ id, etiqueta, error, nueva, registro }:
  { id: string; etiqueta: string; error?: string; nueva?: boolean; registro: UseFormRegisterReturn }) {
  const [visible, setVisible] = useState(false)
  return (
    <Campo id={id} etiqueta={etiqueta} error={error}>
      <div className="relative">
        <input {...atributos(id, error)} className="campo pr-12!" type={visible ? 'text' : 'password'} maxLength={100}
          autoComplete={nueva ? 'new-password' : 'current-password'} {...registro} />
        <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Ocultar la contraseña' : 'Mostrar la contraseña'}
          className="absolute inset-y-0 right-0 grid w-12 place-items-center text-suave hover:text-tinta">
          {visible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      </div>
    </Campo>
  )
}

export const RequisitosDeClave = ({ clave }: { clave: string }) => (
  <ul className="-mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
    {requisitos.map(([texto, cumple]) => (
      <li key={texto} className={`flex items-center gap-1.5 ${cumple(clave) ? 'font-semibold text-exito' : 'text-suave'}`}>
        <Check className={`size-4 transition-transform duration-300 ${cumple(clave) ? 'scale-115' : 'opacity-40'}`} aria-hidden />{texto}
      </li>
    ))}
  </ul>
)
