import { describe, expect, it } from 'vitest'
import { totales } from './carrito'
import { ajustarTexto, dinero, luminosidad } from './formato'

describe('totales', () => {
  it('coincide con el redondeo de la API', () => {
    const t = totales([{ precio: 333.33, cantidad: 3 }], 18)
    expect(t.subtotal).toBeCloseTo(999.99)
    expect(t.itbis).toBe(180)
    expect(t.total).toBeCloseTo(1179.99)
  })
})

describe('ajustarTexto', () => {
  it('no pierde palabras y nunca desborda el área', () => {
    for (const texto of ['Hola', 'Da vida a tus ideas', 'Supercalifragilisticoespialidoso ya', 'a b c d e f g h']) {
      const { renglones, cuerpo } = ajustarTexto(texto, 150, 120)
      expect(renglones.join(' ')).toBe(texto)
      expect(cuerpo * 0.68 * Math.max(...renglones.map((r) => r.length))).toBeLessThanOrEqual(150.01)
      expect(cuerpo * 1.02 * renglones.length).toBeLessThanOrEqual(120.01)
    }
  })
  it('acepta texto vacío', () => expect(ajustarTexto('  ', 100, 100).renglones).toEqual([]))
})

it('formatea dinero y elige tinta legible', () => {
  expect(dinero(1500)).toBe('RD$ 1,500')
  expect(dinero(1179.9)).toBe('RD$ 1,179.90')
  expect(luminosidad('#FFD400')).toBeGreaterThan(150)
  expect(luminosidad('#2323D9')).toBeLessThan(150)
})
