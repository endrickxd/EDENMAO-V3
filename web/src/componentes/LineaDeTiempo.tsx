import { Check, X } from 'lucide-react'
import { motion } from 'motion/react'
import { fechaHora } from '../lib/formato'
import { estados, pasos, type Pedido } from '../lib/tipos'

export function LineaDeTiempo({ pedido }: { pedido: Pedido }) {
  const cancelado = pedido.estado === 'Cancelado'
  // En un pedido cancelado se muestra hasta dónde llegó.
  const alcanzado = cancelado ? pedido.historial.at(-2)?.estado : pedido.estado
  const actual = pasos.indexOf(alcanzado ?? 'Recibido')
  const visibles = cancelado ? pasos.slice(0, actual + 1) : pasos

  return (
    <ol aria-label="Avance del pedido">
      {visibles.map((paso, i) => {
        const hecho = i < actual || pedido.estado === 'Entregado' || cancelado
        const aqui = i === actual && !hecho
        const cambio = pedido.historial.findLast((h) => h.estado === paso)
        const alcanzadoPaso = i <= actual
        return (
          <li key={paso} aria-current={aqui ? 'step' : undefined} className="relative flex gap-4 pb-7 last:pb-0">
            {(i < visibles.length - 1 || cancelado) && (
              <span className="absolute top-9 bottom-0 left-[1.05rem] w-1 -translate-x-1/2 bg-linea" aria-hidden>
                <motion.span className="block size-full origin-top bg-accion" initial={{ scaleY: 0 }} animate={{ scaleY: i < actual || cancelado ? 1 : 0 }} transition={{ duration: 0.35, delay: i * 0.18 }} />
              </span>
            )}
            <span className="relative size-[2.1rem] shrink-0" aria-hidden>
              {aqui && (
                <>
                  <motion.span className="absolute inset-0 rounded-full bg-amarillo" initial={{ x: -26 }} animate={{ x: -4, y: -3 }} transition={{ delay: i * 0.18, duration: 0.6 }} />
                  <motion.span className="absolute inset-0 rounded-full bg-magenta" initial={{ x: 26 }} animate={{ x: 4, y: 3 }} transition={{ delay: i * 0.18, duration: 0.6 }} />
                </>
              )}
              <motion.span
                initial={alcanzadoPaso ? { scale: 0.5 } : false} animate={{ scale: 1 }} transition={{ delay: i * 0.18, type: 'spring', stiffness: 380, damping: 20 }}
                className={`absolute inset-0 grid place-items-center rounded-full font-bold ${hecho ? 'bg-accion text-sobre-accion' : aqui ? 'bg-azul text-white' : 'border-2 border-linea bg-papel text-suave'}`}>
                {hecho ? <Check className="size-4" strokeWidth={3} /> : i + 1}
              </motion.span>
            </span>
            <div className={alcanzadoPaso ? '' : 'text-suave'}>
              <h3 className="leading-[2.1rem]">{estados[paso].nombre}</h3>
              {aqui && <p>{estados[paso].detalle}</p>}
              {alcanzadoPaso && cambio && <p className="text-sm text-suave">{fechaHora(cambio.fecha)}</p>}
              {alcanzadoPaso && cambio?.nota && <p className="mt-1 text-sm break-words">{cambio.nota}</p>}
            </div>
          </li>
        )
      })}
      {cancelado && (
        <li className="flex gap-4 text-peligro">
          <span className="grid size-[2.1rem] shrink-0 place-items-center rounded-full border-2 border-current" aria-hidden><X className="size-4" strokeWidth={3} /></span>
          <div><h3 className="leading-[2.1rem]">Cancelado</h3>{pedido.historial.at(-1)?.nota && <p className="text-sm">{pedido.historial.at(-1)!.nota}</p>}</div>
        </li>
      )}
    </ol>
  )
}
