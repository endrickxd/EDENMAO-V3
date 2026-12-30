---
version: 1
slug: "web-src-paginas-inicio-tsx"
primary_target: "web/src/paginas/Inicio.tsx"
related_targets: []
---

# Portada y sitio de SurPrint

Scope: toda la web de clientes; la portada es la superficie principal. Mode: persuade.
Audience: personas que regalan, negocios locales y equipos de Villa Jaragua y alrededores, casi siempre desde el móvil.
Job: entender que SurPrint imprime el diseño que el cliente envía, elegir producto y pedir.
Proof: fotos reales de trabajos, vista previa viva, boceto aprobado antes de imprimir, reseñas de clientes registrados.
Constraints: la portada solo da la bienvenida; el personalizador vive en otra sección; no se inventan reseñas ni cifras.
Imagery: bienvenida.webp y bienvenida-movil.webp salen de la foto del proyecto original (licencia por confirmar); trabajos/*.webp son fotos del negocio.
Open decisions: licencia de la foto de portada y precios definitivos.

## Direction contract

- **THESIS:** Una tienda en línea conocida y muy bien hecha, blanca con azul, donde el color lo ponen los productos. Refuses: el vacío de la plantilla de imprenta.
- **OWN-WORLD:** Blanco, azul #1f4fff y celeste #dfe8ff; Figtree en pesos 400, 600 y 800; botones azules de radio 12, paneles celestes de radio 32, productos dibujados a color.
- **STORY:** El visitante reconoce el taller, ve productos y trabajos reales, prueba su idea y envía su diseño o hace un pedido.
- **FIRST VIEWPORT:** Navegación sobre blanco; a la izquierda "Bienvenidos a SurPrint" a 80 px, dos líneas sobre el negocio y "Ver productos" en azul con "Enviar mi diseño" al lado; a la derecha panel celeste de 640 por 700 con la persona sonriendo apoyada en el borde inferior.
- **FORM:** Canon de la categoría, elegido por el cliente en la página de decisión; opción fija fuera de la lista ordenada. seed:8b5af346880e9455. Interacción propia: el diseño escrito o subido aparece al instante sobre el producto; movimiento: carrusel de trabajos que avanza solo y se puede pausar.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
