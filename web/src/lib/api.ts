import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { toast } from 'sonner'

export class ErrorApi extends Error {
  constructor(mensaje: string, readonly codigo: number, readonly campos: Record<string, string[]> = {}) {
    super(mensaje)
  }
}

export async function api<T>(ruta: string, metodo = 'GET', cuerpo?: unknown): Promise<T> {
  const esArchivo = cuerpo instanceof FormData
  let r: Response
  try {
    r = await fetch(`/api${ruta}`, {
      method: metodo,
      headers: cuerpo !== undefined && !esArchivo ? { 'Content-Type': 'application/json' } : undefined,
      body: cuerpo === undefined ? undefined : esArchivo ? cuerpo : JSON.stringify(cuerpo),
    })
  } catch {
    throw new ErrorApi('No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.', 0)
  }
  const texto = await r.text()
  if (r.ok) return (texto ? JSON.parse(texto) : undefined) as T

  let problema: { title?: string; errors?: Record<string, string[]> } = {}
  try {
    problema = JSON.parse(texto)
  } catch {
    /* un proxy caído puede responder sin JSON */
  }
  const mensaje =
    r.status === 401 && !problema.title?.includes(' ') ? 'Tu sesión terminó. Entra de nuevo.'
    : r.status === 429 ? 'Demasiados intentos. Espera un minuto y vuelve a probar.'
    : r.status === 413 ? 'La imagen supera los 5 MB.'
    : (problema.title ?? 'El servidor no responde. Inténtalo de nuevo en un momento.')
  throw new ErrorApi(mensaje, r.status, problema.errors)
}

export function subirImagen<T>(ruta: string, archivo: File) {
  if (archivo.size > 5 * 1024 * 1024) throw new ErrorApi('La imagen supera los 5 MB.', 413)
  const datos = new FormData()
  datos.append('archivo', archivo)
  return api<T>(ruta, 'POST', datos)
}

export const avisar = (e: unknown) => {
  toast.error(e instanceof Error ? e.message : 'Algo falló. Inténtalo de nuevo.')
}

/** Coloca los errores de validación del servidor junto a su campo y el resto en un aviso. */
export function repartirErrores<T extends FieldValues>(e: unknown, setError: UseFormSetError<T>, campos: string[]) {
  if (!(e instanceof ErrorApi)) return avisar(e)
  let colocado = false
  for (const [clave, mensajes] of Object.entries(e.campos)) {
    const campo = clave.charAt(0).toLowerCase() + clave.slice(1)
    if (!campos.includes(campo)) continue
    setError(campo as Path<T>, { message: mensajes[0] })
    colocado = true
  }
  if (!colocado) toast.error(Object.values(e.campos)[0]?.[0] ?? e.message)
}
