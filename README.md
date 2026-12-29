# SurPrint

Tienda de productos personalizados: el cliente diseña una camiseta, una taza o un afiche, hace el pedido, aprueba el boceto y sigue cada etapa hasta la entrega.

Nació como proyecto universitario (EDENMAO) para practicar arquitectura limpia. La versión original en Blazor sigue en el historial de Git.

## Arrancar

Necesitas .NET 10, Node 22 o superior y SQL Server Express (`.\SQLEXPRESS`).

```powershell
# Terminal 1: API en http://localhost:5179 (crea la base SurprintDb y los datos de ejemplo)
dotnet run --project src/Surprint.Api

# Terminal 2: sitio en http://localhost:5173
cd web
npm install
npm run dev
```

La documentación de la API está en http://localhost:5179/api/docs.

### Cuentas de ejemplo

Solo existen en desarrollo. Todas usan la contraseña `Surprint2026`.

| Correo | Rol |
| --- | --- |
| admin@surprint.test | Administrador |
| edward@surprint.test | Cliente |
| masuel@surprint.test | Cliente |
| endrick@surprint.test | Cliente |

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `src/Surprint.Domain` | Entidades y reglas: estados del pedido, ITBIS, stock |
| `src/Surprint.Application` | Casos de uso, validaciones e interfaces |
| `src/Surprint.Infrastructure` | EF Core, contraseñas, imágenes y factura en PDF |
| `src/Surprint.Api` | Endpoints, sesión y manejo de errores |
| `web` | React, TypeScript y Tailwind |
| `tests` | Pruebas de dominio y de la API completa |

Las dependencias apuntan hacia adentro: Api → Infrastructure → Application → Domain.

## Estados del pedido

Recibido → En diseño → Por aprobar → En producción → Listo → Entregado

En "Por aprobar" solo el cliente puede continuar: aprueba el boceto o pide cambios, y el pedido vuelve a diseño. Se puede cancelar hasta antes de producir.

## Seguridad y datos

- Tras 5 contraseñas incorrectas la cuenta se bloquea 15 minutos. Además, cada dirección IP puede hacer 10 intentos por minuto.
- Cada compra lleva una clave de solicitud única: repetir el envío devuelve el mismo pedido y la misma factura.
- Un cliente registrado puede dejar una reseña por producto. "Compra verificada" aparece si ya recibió un pedido con ese producto.

## Diseño

`PRODUCT.md` describe el negocio y `DESIGN.md` los colores, la letra y los componentes. La foto de portada está en `web/public/bienvenida.webp` y `bienvenida-movil.webp`; los trabajos del carrusel, en `web/public/trabajos` y `web/src/componentes/Carrusel.tsx`.

## Pruebas

```powershell
dotnet test
cd web; npm test
```

## Publicar

`npm run build` deja el sitio dentro de `src/Surprint.Api/wwwroot`, y la API lo sirve. Fuera de desarrollo:

- Configura `ConnectionStrings__Surprint` y `Tienda__UrlPublica` (la dirección real, para los enlaces de factura).
- Aplica la base con `dotnet ef database update -p src/Surprint.Infrastructure -s src/Surprint.Api`.
- Crea el primer administrador registrándote y cambiando su `Rol` a `Administrador` en la tabla `Usuarios`.
- Usa HTTPS: la cookie de sesión lo exige.
- Guarda la carpeta `App_Data/uploads` en un disco persistente.

El WhatsApp, la ciudad, el enlace del mapa y el ITBIS se cambian en `src/Surprint.Api/appsettings.json`. La factura es un comprobante interno, sin NCF.
