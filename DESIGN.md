---
name: SurPrint
description: Tienda de personalización de Villa Jaragua, blanca y azul, donde el color lo ponen los productos.
colors:
  accion: "#1f4fff"
  accion-fuerte: "#143bd1"
  sobre-accion: "#ffffff"
  papel: "#ffffff"
  hoja: "#f4f6fc"
  cielo: "#dfe8ff"
  tinta: "#15181f"
  suave: "#4a5160"
  linea: "#d9dfec"
  marino: "#0c1a4d"
  peligro: "#b3123f"
  exito: "#14663f"
  whatsapp: "#0b6b3a"
typography:
  display:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "clamp(2.9rem, 5.6vw, 5rem)"
    fontWeight: 800
    lineHeight: 1.04
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 800
    lineHeight: 1.06
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
rounded:
  control: "12px"
  tarjeta: "24px"
  panel: "32px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
  seccion: "80px"
components:
  boton-principal:
    backgroundColor: "{colors.accion}"
    textColor: "{colors.sobre-accion}"
    rounded: "{rounded.control}"
    padding: "0 20px"
  boton-principal-hover:
    backgroundColor: "{colors.accion-fuerte}"
  boton-suave:
    backgroundColor: "{colors.cielo}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.control}"
  campo:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.control}"
---

# Design System: SurPrint

## Overview

Una tienda en línea familiar y bien terminada. El fondo es blanco, el azul marca lo que se puede hacer y los productos aportan el resto del color. El sitio abre en claro; el modo oscuro es una elección del visitante.

## Colors

- **Azul de acción:** botones, enlaces, selección y el bloque "Da vida a tus ideas".
- **Cielo:** paneles de foto, fondos de producto y la franja del carrusel.
- **Hoja:** paneles tranquilos, como el resumen del carrito o las reseñas.
- **Marino:** pie de página y aviso de agotado.

Cada color de superficie y texto tiene su versión oscura en `web/src/estilos.css`. Los colores del logo no se usan en la interfaz, salvo el amarillo que avisa de algo pendiente y el paso actual del pedido.

## Typography

Figtree para todo. 800 en títulos, 600 en botones y etiquetas, 400 en lectura.

## Layout

Contenedor de 84 rem con margen lateral de 1 a 2,5 rem. Las secciones se separan con 80 px. La rejilla de productos tiene 2, 3 o 4 columnas.

## Elevation & Depth

Sin sombras en la interfaz. La profundidad viene de cambiar el tono de la superficie; los productos se muestran siempre con fotos, nunca con dibujos.

## Shapes

12 px en controles, 24 px en tarjetas y diálogos, 32 px en paneles grandes. Círculos para botones de solo icono.

## Components

- **Botones:** `Boton` y `BotonEnlace`, con variantes principal, suave, borde, whatsapp y peligro. Altura mínima de 48 px.
- **Diálogos:** `Dialogo`, sobre `<dialog>` nativo; suben y aparecen en 0,3 s.
- **FotoProducto:** foto real del producto, teñida con el color elegido, con el texto y la imagen del cliente encima. Las fotos están en `web/public/productos` y sus zonas de impresión en `web/src/lib/fotos.ts`.
- **Confirmar:** diálogo para cerrar sesión y quitar del carrito. La opción segura recibe el foco.
- **Movimiento:** el título sube palabra por palabra, las fotos aparecen al bajar, los pasos se conectan y el producto vuela al carrito. Todo se desactiva si el visitante pide menos movimiento.
- **Carrusel:** avanza cada 3,2 s; se detiene con el ratón, el foco, el botón de pausa o si el visitante pide menos movimiento.
- **Estrellas:** doradas solo en calificaciones.

## Do's and Don'ts

- Usa el azul de acción para una sola acción principal por bloque.
- Muestra productos y trabajos reales en lugar de iconos decorativos.
- No escribas reseñas ni cifras inventadas.
- No añadas sombras ni degradados a la interfaz.
