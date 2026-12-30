import { z } from 'zod'

export const reglaEmail = z.string().trim().pipe(z.email('Escribe un correo válido, por ejemplo nombre@correo.com.'))

export const reglaClave = z.string().min(8, 'Usa al menos 8 caracteres.').max(100, 'Usa 100 caracteres como máximo.')
  .regex(/[A-Za-zÁ-ú]/, 'Incluye al menos una letra.').regex(/\d/, 'Incluye al menos un número.')

export const reglaNombre = (que: string) => z.string().trim().min(1, `Escribe ${que}.`).max(50, 'Usa 50 caracteres como máximo.')
  .regex(/^[\p{L} .'-]*$/u, 'Usa solo letras.').regex(/\p{L}/u, 'Usa solo letras.')

export const reglaTelefono = z.string().trim().regex(/^\+?[0-9][0-9\s\-()]{8,18}$/, 'Escribe un teléfono válido, por ejemplo 809-555-0101.')
  .refine((t) => t.replace(/\D/g, '').length >= 10, 'El teléfono debe tener al menos 10 dígitos.')
