import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { BotonEnlace, Dialogo } from './ui'

interface Trabajo { archivo: string; alt: string; titulo: string; detalle: string; ancho: number; alto: number; buscar: string }

const trabajos: Trabajo[] = [
  { archivo: 'aventura-negra', titulo: 'Camiseta con collage', detalle: 'Varias fotos en una sola composición, impresas a todo color sobre tela negra.', alt: 'Camiseta negra con collage de Aventura', ancho: 640, alto: 630, buscar: 'camiseta' },
  { archivo: 'taza', titulo: 'Taza alta en vinil', detalle: 'Silueta cortada en vinil negro sobre una taza alta naranja.', alt: 'Taza alta naranja con silueta en negro', ancho: 640, alto: 640, buscar: 'taza' },
  { archivo: 'caricaturas', titulo: 'Camiseta a todo color', detalle: 'Nueve cuadros con colores planos y bordes limpios.', alt: 'Camiseta negra con nueve caricaturas a todo color', ancho: 536, alto: 703, buscar: 'camiseta' },
  { archivo: 'polo', titulo: 'Polo de uniforme', detalle: 'Logo en el pecho y ribetes en el color de la empresa.', alt: 'Polo blanco con ribetes azules y logo en el pecho', ancho: 502, alto: 403, buscar: 'polo' },
  { archivo: 'navidad', titulo: 'Camisetas de Navidad', detalle: 'Diseños de temporada para la familia o el equipo de trabajo.', alt: 'Camisetas navideñas rojas y verdes', ancho: 900, alto: 908, buscar: 'camiseta' },
  { archivo: 'aventura-blanca', titulo: 'El mismo arte en blanco', detalle: 'Un diseño puede imprimirse en varios colores de camiseta.', alt: 'Camiseta blanca con collage de Aventura', ancho: 640, alto: 660, buscar: 'camiseta' },
  { archivo: 'afiche-rid', titulo: 'Afiche para RID Instalaciones', detalle: 'Logo, lema y fondo listos para imprimir en gran formato.', alt: 'Afiche con el logo de RID Instalaciones', ancho: 447, alto: 310, buscar: 'afiche' },
]

const control = 'grid size-12 place-items-center rounded-full bg-papel text-tinta transition-colors hover:bg-accion hover:text-sobre-accion'

export function Carrusel() {
  const pista = useRef<HTMLUListElement>(null)
  const quieto = useReducedMotion()
  const [pausado, setPausado] = useState(false)
  const [encima, setEncima] = useState(false)
  const [visible, setVisible] = useState(false)
  const [abierto, setAbierto] = useState<number | null>(null)
  const andando = !quieto && !pausado && !encima && visible && abierto === null

  const mover = (sentido: 1 | -1) => {
    const lista = pista.current
    if (!lista) return
    const mitad = (lista.children[trabajos.length] as HTMLElement).offsetLeft - (lista.children[0] as HTMLElement).offsetLeft
    if (sentido > 0 && lista.scrollLeft >= mitad) lista.scrollTo({ left: lista.scrollLeft - mitad, behavior: 'instant' })
    if (sentido < 0 && lista.scrollLeft < 8) lista.scrollTo({ left: mitad, behavior: 'instant' })
    const inicio = (lista.children[0] as HTMLElement).offsetLeft
    const puntos = [...lista.children].map((x) => (x as HTMLElement).offsetLeft - inicio)
    const aqui = lista.scrollLeft
    const destino = sentido > 0 ? puntos.find((x) => x > aqui + 8) : puntos.findLast((x) => x < aqui - 8)
    lista.scrollTo({ left: destino ?? 0, behavior: quieto ? 'instant' : 'smooth' })
  }

  useEffect(() => {
    const observador = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 })
    observador.observe(pista.current!)
    return () => observador.disconnect()
  }, [])

  useEffect(() => {
    if (!andando) return
    const reloj = setInterval(() => mover(1), 3200)
    return () => clearInterval(reloj)
  }, [andando])

  const actual = abierto === null ? null : trabajos[abierto]
  const cambiar = (n: number) => setAbierto((i) => ((i ?? 0) + n + trabajos.length) % trabajos.length)

  return (
    <section id="trabajos" className="@container bg-cielo py-16 md:py-20" aria-roledescription="carrusel" aria-label="Trabajos realizados"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setEncima(true)} onPointerLeave={() => setEncima(false)}
      onFocus={(e) => e.target.matches(':focus-visible') && setEncima(true)} onBlur={() => setEncima(false)}>
      <div className="contenedor mb-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <h2 className="text-4xl md:text-5xl">Salidos de nuestro taller</h2>
          <p className="mt-3 text-lg text-suave">Trabajos reales hechos con el diseño de nuestros clientes.</p>
        </div>
        <div className="flex gap-2">
          {!quieto && <button type="button" className={control} onClick={() => setPausado(!pausado)} aria-label={pausado ? 'Reanudar el carrusel' : 'Pausar el carrusel'}>{pausado ? <Play className="size-5" /> : <Pause className="size-5" />}</button>}
          <button type="button" className={control} onClick={() => mover(-1)} aria-label="Trabajo anterior"><ChevronLeft className="size-6" /></button>
          <button type="button" className={control} onClick={() => mover(1)} aria-label="Trabajo siguiente"><ChevronRight className="size-6" /></button>
        </div>
      </div>
      <ul ref={pista} className="sin-barra flex gap-4 overflow-x-auto px-[max(clamp(1rem,4vw,2.5rem),calc((100cqw-84rem)/2+2.5rem))] md:gap-6">
        {[...trabajos, ...trabajos].map((t, i) => {
          const copia = i >= trabajos.length
          return (
            <li key={i} aria-hidden={copia} className="shrink-0">
              <button type="button" tabIndex={copia ? -1 : undefined} onClick={() => setAbierto(i % trabajos.length)} aria-label={`Ampliar: ${t.titulo}`}
                className="group relative block h-80 overflow-hidden rounded-3xl bg-white md:h-[27rem]" style={{ aspectRatio: `${t.ancho} / ${t.alto}` }}>
                <img src={`/trabajos/${t.archivo}.webp`} alt={copia ? '' : t.alt} width={t.ancho} height={t.alto} loading="lazy" className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-104" />
                <span className="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] rounded-xl bg-papel px-3.5 py-2 text-left font-semibold">{t.titulo}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <Dialogo abierto={actual !== null} cerrar={() => setAbierto(null)} titulo={actual?.titulo ?? ''} ancho="w-[min(60rem,calc(100%-1.5rem))]">
        {actual && (
          <div className="grid gap-6 md:grid-cols-[1.5fr_1fr] md:gap-8" onKeyDown={(e) => { if (e.key === 'ArrowRight') cambiar(1); if (e.key === 'ArrowLeft') cambiar(-1) }}>
            <img src={`/trabajos/${actual.archivo}.webp`} alt={actual.alt} className="max-h-[60dvh] w-full rounded-2xl bg-white object-contain" />
            <div className="flex flex-col gap-6">
              <p className="text-lg">{actual.detalle}</p>
              <BotonEnlace to={`/catalogo?buscar=${actual.buscar}`}>Quiero algo así</BotonEnlace>
              <div className="flex items-center gap-2 md:mt-auto">
                <button type="button" className={`${control} bg-cielo! hover:bg-accion!`} onClick={() => cambiar(-1)} aria-label="Ver el anterior"><ChevronLeft className="size-6" /></button>
                <button type="button" className={`${control} bg-cielo! hover:bg-accion!`} onClick={() => cambiar(1)} aria-label="Ver el siguiente"><ChevronRight className="size-6" /></button>
                <span className="ml-2 text-suave">{abierto! + 1} de {trabajos.length}</span>
              </div>
            </div>
          </div>
        )}
      </Dialogo>
    </section>
  )
}
