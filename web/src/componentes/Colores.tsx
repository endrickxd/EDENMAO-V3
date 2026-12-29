import { nombreColor } from '../lib/formato'

export function Colores({ colores, valor, cambiar, nombre }:
  { colores: string[]; valor: string; cambiar: (c: string) => void; nombre: string }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">Color: <span className="font-normal">{nombreColor(valor)}</span></legend>
      <div className="flex flex-wrap gap-2">
        {colores.map((c) => (
          <label key={c} className="grid size-11 cursor-pointer place-items-center rounded-full border-2 border-transparent has-checked:border-tinta has-focus-visible:outline-3 has-focus-visible:outline-enlace">
            <input type="radio" name={nombre} value={c} checked={c === valor} onChange={() => cambiar(c)} className="sr-only" aria-label={nombreColor(c)} />
            <span className="size-8 rounded-full border border-tinta/30" style={{ background: c }} />
          </label>
        ))}
      </div>
    </fieldset>
  )
}
