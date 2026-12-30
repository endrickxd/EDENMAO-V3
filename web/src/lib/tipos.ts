export type Rol = 'Cliente' | 'Administrador'
export type Genero = 'Femenino' | 'Masculino' | 'Otro' | 'PrefieroNoDecir'
export type Estado =
  | 'Recibido' | 'EnDiseno' | 'EsperandoAprobacion' | 'EnProduccion' | 'Listo' | 'Entregado' | 'Cancelado'

export const siluetas = {
  Camiseta: 'Camiseta', Polo: 'Polo', Taza: 'Taza', TazaAlta: 'Taza alta', Gorra: 'Gorra',
  Bolso: 'Bolso', Afiche: 'Afiche', Banner: 'Banner', Sticker: 'Sticker', Tarjeta: 'Tarjeta',
} as const
export type Silueta = keyof typeof siluetas

export interface Usuario {
  id: number; email: string; nombre: string; apellido: string; telefono: string | null
  direccion: string | null; genero: Genero | null; fotoUrl: string | null; rol: Rol
}
export interface Tienda {
  nombre: string; ciudad: string; direccion: string; horario: string; coordenadas: string; instagram: string; whatsapp: string; mapaUrl: string; porcentajeItbis: number; enlaceWhatsapp: string
}
export interface Categoria { id: number; nombre: string; descripcion: string; cantidadProductos: number }
export interface Tecnica { id: number; nombre: string; descripcion: string; precio: number }
export interface Producto {
  id: number; nombre: string; descripcion: string; precio: number; stock: number; silueta: Silueta
  imagenUrl: string | null; colores: string[]; medidas: string[]; categoriaId: number; categoria: string
  tecnicas: Tecnica[]; calificacion: number | null; cantidadResenas: number
}
export interface Resena {
  id: number; usuarioId: number; nombre: string; fotoUrl: string | null; estrellas: number; comentario: string
  fecha: string; compraVerificada: boolean; productoId: number; producto: string
}
export interface PedidoResumen {
  codigo: string; estado: Estado; fecha: string; total: number; unidades: number; cliente: string
  clienteFoto: string | null; siguientePaso: Estado | null
}
export interface Linea {
  productoId: number; producto: string; silueta: Silueta; tecnica: string | null; precioUnitario: number; cantidad: number
  importe: number; color: string | null; medida: string | null; texto: string | null; disenoUrl: string | null
}
export interface Pedido {
  codigo: string; estado: Estado; fecha: string; cliente: string; telefono: string; direccion: string
  notas: string | null; pruebaUrl: string | null; subtotal: number; porcentajeItbis: number; itbis: number
  total: number; sePuedeCancelar: boolean; siguientePaso: Estado | null; lineas: Linea[]
  historial: { estado: Estado; nota: string | null; fecha: string }[]
  facturaNumero: string; facturaUrl: string; whatsappCliente: string; whatsappTienda: string
}
export interface Cliente {
  id: number; nombre: string; email: string; telefono: string | null; fotoUrl: string | null
  activo: boolean; fechaRegistro: string; pedidos: number
}
export interface Resumen {
  ventasDelMes: number; pedidosDelMes: number; clientes: number
  porEstado: { estado: Estado; cantidad: number }[]; stockBajo: { id: number; nombre: string; stock: number }[]
}

export const estados: Record<Estado, { nombre: string; detalle: string }> = {
  Recibido: { nombre: 'Recibido', detalle: 'Ya tenemos tu pedido.' },
  EnDiseno: { nombre: 'En diseño', detalle: 'Estamos preparando el arte.' },
  EsperandoAprobacion: { nombre: 'Por aprobar', detalle: 'Revisa el boceto y danos el visto bueno.' },
  EnProduccion: { nombre: 'En producción', detalle: 'Tu pedido se está imprimiendo.' },
  Listo: { nombre: 'Listo', detalle: 'Puedes pasar a buscarlo.' },
  Entregado: { nombre: 'Entregado', detalle: 'Gracias por imprimir con nosotros.' },
  Cancelado: { nombre: 'Cancelado', detalle: 'Este pedido no se va a producir.' },
}
export const pasos: Estado[] = ['Recibido', 'EnDiseno', 'EsperandoAprobacion', 'EnProduccion', 'Listo', 'Entregado']

export const generos: Record<Genero, string> = {
  Femenino: 'Femenino', Masculino: 'Masculino', Otro: 'Otro', PrefieroNoDecir: 'Prefiero no decirlo',
}
