import { Star } from 'lucide-react'

const oro = 'fill-[#f5a300] text-[#f5a300]'
const vacia = 'fill-transparent text-suave/60'

export function Estrellas({ valor, className = 'size-4' }: { valor: number; className?: string }) {
  return (
    <span role="img" aria-label={`${valor.toLocaleString('es-DO', { maximumFractionDigits: 1 })} de 5 estrellas`} className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} aria-hidden className={`${className} ${n <= Math.round(valor) ? oro : vacia}`} />)}
    </span>
  )
}

const nombres = ['', 'Malo', 'Regular', 'Bueno', 'Muy bueno', 'Excelente']

export function ElegirEstrellas({ valor, cambiar, error }: { valor: number; cambiar: (n: number) => void; error?: string }) {
  return (
    <fieldset aria-describedby={error ? 'estrellas-error' : undefined}>
      <legend className="mb-1.5 font-semibold">Tu calificación</legend>
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="grid size-12 cursor-pointer place-items-center rounded-lg transition-transform hover:scale-110 has-focus-visible:outline-3 has-focus-visible:outline-enlace">
            <input type="radio" name="estrellas" className="sr-only" checked={valor === n} onChange={() => cambiar(n)} aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}, ${nombres[n].toLowerCase()}`} />
            <Star aria-hidden className={`size-8 ${n <= valor ? oro : vacia}`} />
          </label>
        ))}
        <span className="ml-3 font-semibold" aria-hidden>{nombres[valor]}</span>
      </div>
      {error && <p id="estrellas-error" role="alert" className="mt-1 text-sm text-peligro">{error}</p>}
    </fieldset>
  )
}
