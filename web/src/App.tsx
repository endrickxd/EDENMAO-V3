import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router'
import { Marco } from './componentes/Marco'
import { Aviso, BotonEnlace, Cargando } from './componentes/ui'
import { useSesion } from './lib/datos'
import type { Rol } from './lib/tipos'
import { Acceso } from './paginas/Acceso'
import { Carrito } from './paginas/Carrito'
import { Catalogo } from './paginas/Catalogo'
import { Inicio } from './paginas/Inicio'
import { DetallePedido } from './paginas/DetallePedido'
import { MisPedidos } from './paginas/MisPedidos'
import { Perfil } from './paginas/Perfil'
import { Personalizar } from './paginas/Personalizar'
import { Recuperar, Restablecer } from './paginas/Recuperar'

const Panel = lazy(() => import('./paginas/admin/Panel'))
const AdminPedidos = lazy(() => import('./paginas/admin/Pedidos'))
const AdminProductos = lazy(() => import('./paginas/admin/Productos'))
const AdminCategorias = lazy(() => import('./paginas/admin/Categorias'))
const AdminClientes = lazy(() => import('./paginas/admin/Clientes'))

function Protegida({ rol, children }: { rol?: Rol; children?: ReactNode }) {
  const { usuario, cargando } = useSesion()
  const { pathname } = useLocation()
  if (cargando) return <Cargando />
  if (!usuario) return <Navigate to="/entrar" state={{ volver: pathname }} replace />
  if (rol && usuario.rol !== rol) return <Navigate to={usuario.rol === 'Administrador' ? '/admin' : '/'} replace />
  return children ?? <Outlet />
}

function SubirAlCambiar() {
  const { pathname, hash, key } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash, key])
  return null
}

export function App() {
  return (
    <>
      <SubirAlCambiar />
      <Routes>
        <Route element={<Marco />}>
          <Route index element={<Inicio />} />
          <Route path="catalogo" element={<Catalogo />} />
          <Route path="producto/:id" element={<Personalizar />} />
          <Route path="carrito" element={<Carrito />} />
          <Route path="entrar" element={<Acceso key="entrar" modo="entrar" />} />
          <Route path="registro" element={<Acceso key="registro" modo="registro" />} />
          <Route path="recuperar" element={<Recuperar />} />
          <Route path="restablecer" element={<Restablecer />} />
          <Route path="perfil" element={<Protegida><Perfil /></Protegida>} />
          <Route element={<Protegida rol="Cliente" />}>
            <Route path="pedidos" element={<MisPedidos />} />
            <Route path="pedidos/:codigo" element={<DetallePedido />} />
          </Route>
          <Route path="admin" element={<Protegida rol="Administrador"><Suspense fallback={<Cargando />}><Panel /></Suspense></Protegida>}>
            <Route index element={<AdminPedidos />} />
            <Route path="pedidos/:codigo" element={<DetallePedido admin />} />
            <Route path="productos" element={<AdminProductos />} />
            <Route path="categorias" element={<AdminCategorias />} />
            <Route path="clientes" element={<AdminClientes />} />
          </Route>
          <Route path="*" element={<Aviso titulo="Esta página no existe" accion={<BotonEnlace to="/catalogo">Ver el catálogo</BotonEnlace>} />} />
        </Route>
      </Routes>
    </>
  )
}
