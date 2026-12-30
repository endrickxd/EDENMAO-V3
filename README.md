# SurPrint

Tienda en línea de un taller de personalización de Villa Jaragua, República Dominicana.

## Cómo nace

Empezó como EDENMAO, un proyecto universitario hecho con Blazor para practicar arquitectura limpia. Con el tiempo se retomó para darle un uso real: ser la tienda de SurPrint, un taller que imprime camisetas, tazas, gorras, afiches y tarjetas con el diseño de cada cliente. El backend y el sitio se rehicieron, y los commits originales siguen en el historial.

## Qué hace

**El cliente**

- Elige un producto, le pone su texto o su imagen y ve cómo queda.
- Hace el pedido, aprueba el boceto o pide cambios, y sigue cada etapa hasta la entrega.
- Recibe la factura en PDF y puede compartirla por WhatsApp.
- Deja reseñas, edita su perfil y recupera su contraseña por correo.

**El administrador**

- Mueve los pedidos de una etapa a otra y envía los bocetos.
- Gestiona productos, categorías y clientes.
- Consulta las ventas del mes y los productos con poco stock.

## Stack

| Parte | Tecnologías |
| --- | --- |
| Backend | .NET 10, ASP.NET Core Minimal APIs, Entity Framework Core 10, SQL Server |
| Validación y servicios | FluentValidation, QuestPDF (facturas), MailKit (correos), Serilog (registros) |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4 |
| Datos y formularios | TanStack Query, React Hook Form, Zod |
| Animaciones | Motion |
| Pruebas | xUnit, Vitest |

## Arquitectura

El backend sigue la arquitectura limpia: cada capa solo conoce a las que tiene más adentro, y el dominio no depende de ninguna.

```mermaid
flowchart LR
    Web[web<br/>React] -->|HTTP| Api
    Api --> Infrastructure
    Api --> Application
    Infrastructure --> Application
    Application --> Domain
```

| Capa | Responsabilidad |
| --- | --- |
| `src/Surprint.Domain` | Entidades y reglas del negocio: etapas del pedido, ITBIS, stock y bloqueo de cuentas |
| `src/Surprint.Application` | Casos de uso, validaciones e interfaces de lo que necesita del exterior |
| `src/Surprint.Infrastructure` | Implementa esas interfaces: base de datos, imágenes, facturas y correos |
| `src/Surprint.Api` | Endpoints, sesión con cookies, permisos y manejo de errores |
| `web` | Sitio de la tienda y panel de administración |
| `tests` | Pruebas del dominio y de la API completa |
