import { motion } from 'motion/react'
import type { ReactNode } from 'react'

const curva = [0.16, 1, 0.3, 1] as const

export const Aparece = ({ children, className, retraso = 0 }: { children: ReactNode; className?: string; retraso?: number }) => (
  <motion.div className={className} initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.7, delay: retraso, ease: curva }}>{children}</motion.div>
)

export const Palabras = ({ texto }: { texto: string }) => (
  <>
    <span className="sr-only">{texto}</span>
    <span aria-hidden>
      {texto.split(' ').map((palabra, i) => (
        <span key={i} className="-mb-[0.18em] inline-block overflow-hidden pb-[0.18em] align-bottom">
          <motion.span className="inline-block whitespace-pre" initial={{ y: '115%' }} animate={{ y: 0 }} transition={{ duration: 0.8, delay: 0.1 + i * 0.1, ease: curva }}>{`${palabra} `}</motion.span>
        </span>
      ))}
    </span>
  </>
)

export function volarAlCarrito(origen: HTMLElement | null) {
  const destino = document.querySelector('[data-carrito]')
  if (!origen || !destino || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const a = origen.getBoundingClientRect()
  const b = destino.getBoundingClientRect()
  const copia = origen.cloneNode(true) as HTMLElement
  copia.removeAttribute('role')
  copia.removeAttribute('aria-label')
  copia.setAttribute('aria-hidden', 'true')
  Object.assign(copia.style, {
    position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`,
    maxWidth: 'none', margin: '0', zIndex: '60', pointerEvents: 'none',
  })
  document.body.append(copia)
  const x = b.left + b.width / 2 - a.left - a.width / 2
  const y = b.top + b.height / 2 - a.top - a.height / 2
  const vuelo = copia.animate([
    { transform: 'none', opacity: 1 },
    { transform: `translate(${x * 0.45}px, ${y * 0.75 - 50}px) scale(0.42) rotate(5deg)`, opacity: 1, offset: 0.55 },
    { transform: `translate(${x}px, ${y}px) scale(0.05) rotate(12deg)`, opacity: 0.5 },
  ], { duration: 750, easing: 'cubic-bezier(0.45, 0, 0.25, 1)' })
  vuelo.onfinish = vuelo.oncancel = () => {
    copia.remove()
    destino.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 350, easing: 'ease-out' })
  }
}
