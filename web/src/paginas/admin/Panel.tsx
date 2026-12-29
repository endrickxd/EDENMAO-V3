import { NavLink, Outlet } from 'react-router'

const secciones = [['/admin', 'Pedidos'], ['/admin/productos', 'Productos'], ['/admin/categorias', 'Categorías'], ['/admin/clientes', 'Clientes']]

export default function Panel() {
  return (
    <div className="contenedor py-6">
      <title>Panel | SurPrint</title>
      <nav aria-label="Panel" className="-mx-4 mb-8 flex gap-1 overflow-x-auto border-b border-linea px-4">
        {secciones.map(([a, nombre]) => (
          <NavLink key={a} to={a} end={a === '/admin'} className={({ isActive }) =>
            `-mb-px flex min-h-12 shrink-0 items-center border-b-3 px-4 font-semibold ${isActive ? 'border-accion text-enlace' : 'border-transparent text-suave hover:text-tinta'}`}>
            {nombre}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  )
}
