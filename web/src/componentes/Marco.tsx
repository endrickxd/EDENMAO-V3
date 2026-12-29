import { useQuery } from '@tanstack/react-query'
import { Clock, MapPin, Menu, MessageCircle, Moon, ShoppingBag, Sun, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { toast, Toaster } from 'sonner'
import { api, avisar } from '../lib/api'
import { useCarrito } from '../lib/carrito'
import { consultas, useSesion } from '../lib/datos'
import { Avatar, claseBoton, Confirmar } from './ui'

function useTema() {
  const [tema, setTema] = useState(document.documentElement.dataset.tema ?? 'claro')
  const alternar = () => {
    const nuevo = tema === 'oscuro' ? 'claro' : 'oscuro'
    document.documentElement.dataset.tema = nuevo
    localStorage.setItem('tema', nuevo)
    setTema(nuevo)
  }
  return { oscuro: tema === 'oscuro', alternar }
}

const pie = 'flex min-h-10 items-center text-white/85 hover:text-white hover:underline'
const icono = 'relative grid size-11 place-items-center rounded-full hover:bg-cielo'

export function Marco() {
  const { usuario, guardar } = useSesion()
  const { oscuro, alternar } = useTema()
  const { data: tienda } = useQuery(consultas.tienda)
  const unidades = useCarrito().reduce((s, a) => s + a.cantidad, 0)
  const [abierto, setAbierto] = useState(false)
  const [saliendo, setSaliendo] = useState<'no' | 'preguntar' | 'cerrando' | 'fuera'>('no')
  const { pathname, hash } = useLocation()
  const navegar = useNavigate()
  useEffect(() => setAbierto(false), [pathname, hash])
  useEffect(() => {
    if (saliendo !== 'fuera' || pathname !== '/') return
    guardar(null)
    setSaliendo('no')
    toast.success('Cerraste tu sesión')
  }, [saliendo, pathname, guardar])

  const esAdmin = usuario?.rol === 'Administrador'
  const enlaces = [
    ['/catalogo', 'Catálogo'],
    ...(esAdmin ? [['/admin', 'Panel']] : [['/#trabajos', 'Trabajos'], ['/#como-funciona', 'Cómo funciona'], ['/#ubicacion', 'Ubicación']]),
    ...(usuario && !esAdmin ? [['/pedidos', 'Mis pedidos']] : []),
  ]

  const salir = async () => {
    setSaliendo('cerrando')
    try {
      await api('/auth/salir', 'POST')
      setSaliendo('fuera')
      navegar('/')
    } catch (e) {
      avisar(e)
      setSaliendo('no')
    }
  }

  const menu = enlaces.map(([a, nombre]) => (
    <NavLink key={a} to={a} onClick={() => setAbierto(false)} className={({ isActive }) =>
      `flex min-h-11 items-center rounded-xl px-3.5 font-semibold whitespace-nowrap hover:bg-cielo ${isActive && !a.includes('#') ? 'text-enlace' : ''}`}>
      {nombre}
    </NavLink>
  ))

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#contenido" className="sr-only z-50 bg-hoja p-3 focus:not-sr-only focus:absolute">Saltar al contenido</a>
      <header className="sticky top-0 z-30 bg-papel">
        <div className="contenedor flex h-18 items-center gap-2 lg:h-21">
          <Link to="/" className="mr-auto flex items-center gap-2 text-2xl font-extrabold tracking-tight">
            <img src="/logo.svg" alt="" className="size-10" />SurPrint
          </Link>
          <nav aria-label="Principal" className="hidden items-center gap-1 lg:flex">{menu}</nav>
          <button type="button" onClick={alternar} className={icono} aria-label={oscuro ? 'Usar modo claro' : 'Usar modo oscuro'}>
            <motion.span key={String(oscuro)} initial={{ rotate: -90, scale: 0.5 }} animate={{ rotate: 0, scale: 1 }}>{oscuro ? <Sun className="size-5" /> : <Moon className="size-5" />}</motion.span>
          </button>
          {!esAdmin && (
            <Link to="/carrito" data-carrito className={icono} aria-label={`Carrito, ${unidades} ${unidades === 1 ? 'unidad' : 'unidades'}`}>
              <ShoppingBag className="size-5" />
              {unidades > 0 && (
                <motion.span key={unidades} initial={{ scale: 1.6 }} animate={{ scale: 1 }}
                  className="absolute top-0.5 right-0 grid h-5 min-w-5 place-items-center rounded-full bg-accion px-1 text-xs font-bold text-white">
                  {unidades}
                </motion.span>
              )}
            </Link>
          )}
          <div className="hidden items-center gap-2 lg:flex">
            {usuario ? (
              <>
                <Link to="/perfil" className="flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold hover:bg-cielo">
                  <Avatar foto={usuario.fotoUrl} nombre="" className="size-8" />{usuario.nombre}
                </Link>
                <button type="button" onClick={() => setSaliendo('preguntar')} className="min-h-11 rounded-lg px-3 text-suave hover:text-tinta">Cerrar sesión</button>
              </>
            ) : <Link to="/entrar" className={claseBoton('principal', 'ml-1 rounded-full! px-6!')}>Entrar</Link>}
          </div>
          <button type="button" className={`${icono} lg:hidden`} aria-expanded={abierto} aria-controls="menu-movil"
            aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'} onClick={() => setAbierto(!abierto)}>
            {abierto ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
        <AnimatePresence initial={false}>
        {abierto && (
          <motion.div key="menu" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }} className="overflow-hidden lg:hidden">
          <nav id="menu-movil" aria-label="Menú" className="contenedor grid gap-1 border-t border-linea py-3 text-lg">
            {menu}
            {usuario ? (
              <>
                <NavLink to="/perfil" className="flex min-h-11 items-center gap-3 rounded-lg px-3 font-semibold">
                  <Avatar foto={usuario.fotoUrl} nombre="" className="size-8" />Mi perfil
                </NavLink>
                <button type="button" onClick={() => setSaliendo('preguntar')} className="min-h-11 px-3 text-left font-semibold">Cerrar sesión</button>
              </>
            ) : <Link to="/entrar" className={claseBoton('principal', 'mt-2')}>Entrar</Link>}
          </nav>
          </motion.div>
        )}
        </AnimatePresence>
      </header>

      <main id="contenido" className={`flex-1 ${pathname === '/' ? '' : 'pb-16'}`}>
        <motion.div key={pathname.split('/')[1]} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }}><Outlet /></motion.div>
      </main>

      <footer className="bg-marino text-white">
        <div className="contenedor grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.4fr] lg:gap-14 lg:py-18">
          <div className="sm:max-lg:col-span-2">
            <Link to="/" className="inline-flex items-center gap-3 text-3xl font-extrabold tracking-tight"><img src="/logo.svg" alt="" className="size-12 rounded-xl bg-white p-1.5" />SurPrint</Link>
            <p className="mt-4 max-w-sm text-lg text-white/85">Personalizamos camisetas, tazas, gorras, afiches y tarjetas con el diseño que nos envías.</p>
            {tienda && <a href={tienda.enlaceWhatsapp} target="_blank" rel="noreferrer" className={claseBoton('whatsapp', 'mt-6')}><MessageCircle className="size-5" aria-hidden />WhatsApp {tienda.whatsapp}</a>}
          </div>
          <nav aria-label="Tienda">
            <h2 className="mb-2 text-xl">Tienda</h2>
            {[['/catalogo', 'Catálogo'], ['/#ideas', 'Diseñar en línea'], ['/#trabajos', 'Trabajos'], ['/#como-funciona', 'Cómo funciona']].map(([a, n]) => <Link key={a} to={a} className={pie}>{n}</Link>)}
          </nav>
          <nav aria-label="Tu cuenta">
            <h2 className="mb-2 text-xl">Tu cuenta</h2>
            {(usuario ? [['/perfil', 'Mi perfil'], esAdmin ? ['/admin', 'Panel'] : ['/pedidos', 'Mis pedidos']] : [['/entrar', 'Entrar'], ['/registro', 'Crear cuenta'], ['/carrito', 'Carrito']]).map(([a, n]) => <Link key={a} to={a} className={pie}>{n}</Link>)}
          </nav>
          <div>
            <h2 className="mb-2 text-xl">Visítanos</h2>
            <address className="py-1.5 not-italic text-white/85">{tienda?.direccion ?? 'Villa Jaragua'}<br />Bahoruco, República Dominicana</address>
            {tienda?.horario && <p className="flex items-center gap-2 py-1.5 text-white/85"><Clock className="size-5 shrink-0" aria-hidden />{tienda.horario}</p>}
            {tienda && <a href={tienda.mapaUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4"><MapPin className="size-5" aria-hidden />Abrir en Google Maps</a>}
            {tienda?.instagram && <a href={tienda.instagram} target="_blank" rel="noreferrer" className={pie}>Instagram</a>}
          </div>
        </div>
        <p className="contenedor border-t border-white/20 py-6 text-sm text-white/80">© {new Date().getFullYear()} SurPrint, Villa Jaragua</p>
      </footer>
      <Confirmar abierto={saliendo === 'preguntar' || saliendo === 'cerrando'} cerrar={() => setSaliendo((s) => (s === 'preguntar' ? 'no' : s))} titulo="¿Cerrar tu sesión?" accion="Cerrar sesión" conservar="Seguir aquí" confirmar={salir} cargando={saliendo === 'cerrando'}>
        <p className="text-lg text-suave">{esAdmin ? 'Tendrás que entrar de nuevo para gestionar los pedidos.' : unidades > 0 ? 'Tu carrito se queda guardado en este equipo. Para hacer el pedido tendrás que entrar de nuevo.' : 'Para ver tus pedidos tendrás que entrar de nuevo.'}</p>
      </Confirmar>
      <Toaster position="bottom-center" richColors theme={oscuro ? 'dark' : 'light'} />
    </div>
  )
}
