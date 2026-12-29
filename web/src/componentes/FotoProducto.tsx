import { ajustarTexto, luminosidad } from '../lib/formato'
import { fotoDe } from '../lib/fotos'
import type { Silueta } from '../lib/tipos'

interface Props {
  silueta: Silueta
  nombre?: string
  color?: string
  texto?: string | null
  imagen?: string | null
  className?: string
  titulo?: string
  grande?: boolean
}

export function FotoProducto({ silueta, nombre, color = '#FFFFFF', texto, imagen, className = '', titulo, grande }: Props) {
  const { archivo, areas, fija } = fotoDe(silueta, nombre)
  const ruta = `/productos/${archivo}`
  const luz = fija ? 0 : luminosidad(color)
  const forma = { maskImage: `url(${ruta}-forma.webp)`, maskSize: '100% 100%' }

  return (
    <div className={`relative isolate overflow-hidden bg-cielo ${className}`} role={titulo ? 'img' : undefined} aria-label={titulo} aria-hidden={titulo ? undefined : true}>
      <img src={`${ruta}${grande ? '' : '-480'}.webp`} alt="" width={1000} height={1000} loading={grande ? 'eager' : 'lazy'} decoding="async" className="absolute inset-0 size-full" />
      {!fija && luz < 250 && (
        <span className="absolute inset-0 mix-blend-multiply transition-colors duration-300" style={{ ...forma, background: color }} />
      )}
      {!fija && luz < 70 && (
        <span className="absolute inset-0 bg-size-[100%_100%] opacity-10 mix-blend-screen" style={{ ...forma, backgroundImage: `url(${ruta}-480.webp)` }} />
      )}
      <svg viewBox="0 0 1000 1000" className="absolute inset-0 size-full">
        {areas.map((area) => <Impresion key={area[1]} area={area} texto={texto} imagen={imagen} claro={luz > 150} />)}
      </svg>
    </div>
  )
}

function Impresion({ area: [x, y, ancho, alto], texto, imagen, claro }:
  { area: [number, number, number, number]; texto?: string | null; imagen?: string | null; claro: boolean }) {
  const altoTexto = imagen && texto ? alto * 0.26 : alto
  const { renglones, cuerpo } = ajustarTexto(texto ?? '', ancho, altoTexto)
  const letra = Math.min(cuerpo, 190)
  const centro = y + alto - altoTexto / 2
  return (
    <>
      {imagen && <image href={imagen} x={x} y={y} width={ancho} height={texto ? alto * 0.7 : alto} preserveAspectRatio="xMidYMid meet" />}
      {renglones.length > 0 && (
        <text textAnchor="middle" fontSize={letra} fontWeight="800" fill={claro ? '#143bd1' : '#ffffff'} opacity=".93" style={{ letterSpacing: '-0.02em' }}>
          {renglones.map((r, i) => (
            <tspan key={i} x={x + ancho / 2} y={centro + (i - (renglones.length - 1) / 2) * letra * 1.02 + letra * 0.35}>{r}</tspan>
          ))}
        </text>
      )}
    </>
  )
}
