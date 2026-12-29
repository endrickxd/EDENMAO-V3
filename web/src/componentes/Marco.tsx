import { useQuery } from '@tanstack/react-query'
import { Menu, MessageCircle, Moon, ShoppingBag, Sun, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { Toaster } from 'sonner'
import { api, avisar } from '../lib/api'
import { useCarrito } from '../lib/carrito'
import { consultas, useSesion } from '../lib/datos'
import { Avatar, claseBoton } from './ui'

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

const icono = 'relative grid size-11 place-items-center rounded-lg hover:bg-linea/60'

export function Marco() {
  const { usuario, guardar } = useSesion()
  const { oscuro, alternar } = useTema()
  const { data: tienda } = useQuery(consultas.tienda)
  const unidades = useCarrito().reduce((s, a) => s + a.cantidad, 0)
  const [abierto, setAbierto] = useState(false)
  const { pathname } = useLocation()
  const navegar = useNavigate()
  useEffect(() => setAbierto(false), [pathname])

  const esAdmin = usuario?.rol === 'Administrador'
  const enlaces = [
    ['/catalogo', 'Catálogo'],
    ...(esAdmin ? [['/admin', 'Panel']] : usuario ? [['/pedidos', 'Mis pedidos']] : []),
  ]

  const salir = async () => {
    try {
      await api('/auth/salir', 'POST')
      guardar(null)
      navegar('/')
    } catch (e) {
      avisar(e)
    }
  }

  const menu = enlaces.map(([a, nombre]) => (
    <NavLink key={a} to={a} className={({ isActive }) =>
      `flex min-h-11 items-center rounded-lg px-3 font-semibold hover:bg-linea/60 ${isActive ? 'text-enlace' : ''}`}>
      {nombre}
    </NavLink>
  ))

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#contenido" className="sr-only z-50 bg-hoja p-3 focus:not-sr-only focus:absolute">Saltar al contenido</a>
      <header className="sticky top-0 z-30 border-b border-linea bg-papel">
        <div className="contenedor flex h-16 items-center gap-2">
          <Link to="/" className="mr-auto flex items-center gap-2 text-xl font-extrabold tracking-tight [font-stretch:115%]">
            <img src="/logo.svg" alt="" className="size-9" />SurPrint
          </Link>
          <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">{menu}</nav>
          <button type="button" onClick={alternar} className={icono} aria-label={oscuro ? 'Usar modo claro' : 'Usar modo oscuro'}>
            {oscuro ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </button>
          {!esAdmin && (
            <Link to="/carrito" className={icono} aria-label={`Carrito, ${unidades} ${unidades === 1 ? 'unidad' : 'unidades'}`}>
              <ShoppingBag className="size-5" />
              {unidades > 0 && (
                <motion.span key={unidades} initial={{ scale: 1.6 }} animate={{ scale: 1 }}
                  className="absolute top-0.5 right-0 grid h-5 min-w-5 place-items-center rounded-full bg-[#c70f6a] px-1 text-xs font-bold text-white">
                  {unidades}
                </motion.span>
              )}
            </Link>
          )}
          <div className="hidden items-center gap-2 md:flex">
            {usuario ? (
              <>
                <Link to="/perfil" className="flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold hover:bg-linea/60">
                  <Avatar foto={usuario.fotoUrl} nombre="" className="size-8" />{usuario.nombre}
                </Link>
                <button type="button" onClick={salir} className="min-h-11 rounded-lg px-3 text-suave hover:text-tinta">Salir</button>
              </>
            ) : <Link to="/entrar" className={claseBoton()}>Entrar</Link>}
          </div>
          <button type="button" className={`${icono} md:hidden`} aria-expanded={abierto} aria-controls="menu-movil"
            aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'} onClick={() => setAbierto(!abierto)}>
            {abierto ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
        {abierto && (
          <nav id="menu-movil" aria-label="Menú" className="contenedor grid gap-1 border-t border-linea py-3 text-lg md:hidden">
            {menu}
            {usuario ? (
              <>
                <NavLink to="/perfil" className="flex min-h-11 items-center gap-3 rounded-lg px-3 font-semibold">
                  <Avatar foto={usuario.fotoUrl} nombre="" className="size-8" />Mi perfil
                </NavLink>
                <button type="button" onClick={salir} className="min-h-11 px-3 text-left font-semibold">Salir</button>
              </>
            ) : <Link to="/entrar" className={claseBoton('principal', 'mt-2')}>Entrar</Link>}
          </nav>
        )}
      </header>

      <main id="contenido" className="flex-1"><Outlet /></main>

      <footer className="mt-20 bg-marino text-white">
        <div className="contenedor flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-2xl font-extrabold [font-stretch:120%]">Da vida a tus ideas</p>
            <p className="mt-1 text-white/75">SurPrint, {tienda?.ciudad ?? 'Barahona'}</p>
          </div>
          {tienda && (
            <a href={tienda.enlaceWhatsapp} target="_blank" rel="noreferrer" className={claseBoton('whatsapp')}>
              <MessageCircle className="size-5" aria-hidden />WhatsApp {tienda.whatsapp}
            </a>
          )}
        </div>
      </footer>
      <Toaster position="bottom-center" richColors theme={oscuro ? 'dark' : 'light'} />
    </div>
  )
}
