import { useId, type ReactNode } from 'react'
import { ajustarTexto, esClaro } from '../lib/formato'
import type { Silueta } from '../lib/tipos'

interface Forma {
  /** Contorno que recibe el color del producto. */
  cuerpo: ReactNode
  /** Costuras y pliegues dibujados encima, sin relleno. */
  detalle?: ReactNode
  /** Piezas detrás del cuerpo, como el asa de la taza. */
  detras?: ReactNode
  /** Zona donde se imprime: x, y, ancho, alto. */
  area: [number, number, number, number]
}

const CAMISETA = 'M142 62 72 92 24 172l54 34 26-34v178q96 14 192 0V172l26 34 54-34-48-80-70-30q-58 44-116 0Z'

const formas: Record<Silueta, Forma> = {
  Camiseta: {
    cuerpo: <path d={CAMISETA} />,
    detalle: <><path d="M130 67q70 58 140 0" /><path d="M104 172q4-30-4-52M296 172q-4-30 4-52M112 330q88 12 176 0" opacity=".45" /></>,
    area: [128, 132, 144, 150],
  },
  Polo: {
    cuerpo: <path d={CAMISETA} />,
    detalle: <><path d="m142 62 58 62 58-62-18-12h-80Z" fill="var(--color-prenda)" /><path d="M186 110v66h28v-66M200 134v.1M200 154v.1" /><path d="M104 172q4-30-4-52M296 172q-4-30 4-52M36 164l54 34M364 164l-54 34" opacity=".45" /></>,
    area: [218, 132, 66, 50],
  },
  Taza: {
    detras: <path d="M296 142h30q44 0 44 62t-52 66h-24" fill="none" stroke="var(--color-prenda)" strokeWidth="26" />,
    cuerpo: <path d="M80 100q110-26 220 0v206q0 26-26 30-84 10-168 0-26-4-26-30Z" />,
    detalle: <><ellipse cx="190" cy="100" rx="110" ry="17" fill="#0002" /><path d="M98 134v170" opacity=".3" /></>,
    area: [106, 138, 168, 168],
  },
  TazaAlta: {
    detras: <path d="M272 122h34q42 0 34 62t-60 76h-20" fill="none" stroke="var(--color-prenda)" strokeWidth="24" />,
    cuerpo: <path d="M94 62q96-24 192 0l-24 278q-2 16-18 18-54 6-108 0-16-2-18-18Z" />,
    detalle: <><ellipse cx="190" cy="62" rx="96" ry="15" fill="#0002" /><path d="m116 96 16 226" opacity=".3" /></>,
    area: [128, 112, 124, 190],
  },
  Gorra: {
    detras: <path d="M58 236q-46 12-48 46 0 14 26 10 90-26 200-20l10-40Z" fill="var(--color-prenda)" stroke="var(--color-costura)" strokeWidth="4" />,
    cuerpo: <path d="M58 240Q62 96 212 92q150 4 158 132 2 30-34 36-138-34-278-20Z" />,
    detalle: <><path d="M212 92q-78 40-90 144M212 92q92 34 104 158" opacity=".45" /><circle cx="212" cy="90" r="9" fill="var(--color-prenda)" /></>,
    area: [138, 132, 150, 88],
  },
  Bolso: {
    detras: <path d="M140 150V84q0-46 60-46t60 46v66" fill="none" stroke="var(--color-prenda)" strokeWidth="16" />,
    cuerpo: <path d="M88 132h224l16 220q-128 16-256 0Z" />,
    detalle: <path d="M87 150h226M140 132v34M260 132v34" opacity=".5" />,
    area: [118, 180, 164, 144],
  },
  Afiche: { cuerpo: <path d="M88 30h224v340H88Z" />, area: [108, 60, 184, 280] },
  Banner: {
    cuerpo: <path d="M18 98h364v204H18Z" />,
    detalle: <><circle cx="34" cy="114" r="5" /><circle cx="366" cy="114" r="5" /><circle cx="34" cy="286" r="5" /><circle cx="366" cy="286" r="5" /></>,
    area: [52, 124, 296, 152],
  },
  Sticker: {
    detras: <circle cx="200" cy="200" r="158" fill="#fff" stroke="#0002" strokeWidth="3" />,
    cuerpo: <circle cx="200" cy="200" r="142" />,
    detalle: <path d="M302 300q-34-8-28 26" opacity=".5" />,
    area: [104, 128, 192, 144],
  },
  Tarjeta: {
    detras: <path d="M62 86h300v176H62Z" fill="#ffdd00" />,
    cuerpo: <path d="M38 122h300v176H38Z" />,
    area: [64, 150, 248, 120],
  },
}

interface Props {
  silueta: Silueta
  color?: string
  texto?: string | null
  imagen?: string | null
  className?: string
  /** Descripción para lectores de pantalla; sin ella, el dibujo se trata como decorativo. */
  titulo?: string
}

export function Mockup({ silueta, color = '#FFFFFF', texto, imagen, className, titulo }: Props) {
  const id = useId()
  const { cuerpo, detalle, detras, area } = formas[silueta]
  const [x, y, ancho, alto] = area
  const claro = esClaro(color)
  const altoTexto = imagen && texto ? alto * 0.26 : alto
  const { renglones, cuerpo: tamano } = ajustarTexto(texto ?? '', ancho, altoTexto)
  const letra = Math.min(tamano, 84)
  const centroTexto = y + alto - altoTexto / 2
  const costura = claro ? '#14163d55' : '#ffffff59'

  return (
    <svg
      viewBox="0 0 400 400"
      className={className}
      role={titulo ? 'img' : undefined}
      aria-label={titulo}
      aria-hidden={titulo ? undefined : true}
      style={{ '--color-prenda': color, '--color-costura': costura } as React.CSSProperties}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <clipPath id={id}><rect x={x} y={y} width={ancho} height={imagen && texto ? alto * 0.7 : alto} /></clipPath>
      </defs>
      {detras}
      <g fill={color} stroke={costura} strokeWidth="3" style={{ transition: 'fill .25s' }}>{cuerpo}</g>
      {detalle && <g fill="none" stroke={costura} strokeWidth="4">{detalle}</g>}
      {imagen && (
        <image
          href={imagen} x={x} y={y} width={ancho} height={texto ? alto * 0.7 : alto}
          preserveAspectRatio="xMidYMid meet" clipPath={`url(#${id})`}
        />
      )}
      {renglones.length > 0 && (
        <text
          textAnchor="middle" fontSize={letra} fontWeight="800" fill={claro ? '#2323d9' : '#ffffff'}
          style={{ fontStretch: '100%', letterSpacing: '-0.02em' }}
        >
          {renglones.map((r, i) => (
            <tspan key={i} x={x + ancho / 2} y={centroTexto + (i - (renglones.length - 1) / 2) * letra * 1.02 + letra * 0.35}>{r}</tspan>
          ))}
        </text>
      )}
    </svg>
  )
}
