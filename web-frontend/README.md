# FARMAGRO · Frontend web

Aplicación web de FARMAGRO con dos experiencias: una **tienda** pública para clientes (catálogo, carrito, pedidos, cuenta) y un **panel administrativo** (dashboard, inventario, productos, proveedores, compras, ventas, entregas, personas y analítica).

## Tecnologías

React 18 · TypeScript · Vite · React Router 6 · Zustand · Axios · Vitest · ESLint · Nginx (producción)

## Estructura

```
src/
├── app/        Router, layouts y navegación
├── features/   Un módulo por dominio: auth, storefront, dashboard, products, inventory,
│               suppliers, purchases, sales, deliveries, persons, locations, analytics
├── shared/     Cliente HTTP y utilidades comunes
└── test/       Pruebas de contrato de la API
docs/api/       Contratos OpenAPI de los dos backends
```

## Ejecución local

Requiere Node 20+ y los backends en marcha (funcional en `:8080`, analítico en `:8000`).

```bash
cp .env.example .env
npm ci
npm run dev        # http://localhost:5173
```

El servidor de desarrollo reenvía `/api` a los backends mediante las variables `VITE_*_PROXY_TARGET`.

## Scripts

| Comando | Acción |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Comprobación de tipos y build de producción |
| `npm run lint` | ESLint |
| `npm test` | Pruebas con Vitest |
| `npm run check` | Lint + pruebas + build |

## Docker

La imagen compila la app y la sirve con Nginx (puerto `8080`), que reenvía `/api/v1/analytics/` y `/api/` a los backends mediante `ANALYTICS_UPSTREAM` y `BACKEND_UPSTREAM`.

```bash
docker build -t farmagro-web .
docker run -p 3000:8080 \
  -e BACKEND_UPSTREAM=http://host.docker.internal:8080 \
  -e ANALYTICS_UPSTREAM=http://host.docker.internal:8000 farmagro-web
```
