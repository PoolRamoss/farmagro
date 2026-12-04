# 🌱 FARMAGRO

![Backend funcional](https://github.com/PoolRamoss/farmagro/actions/workflows/backend-funcional.yml/badge.svg) ![Backend analítico](https://github.com/PoolRamoss/farmagro/actions/workflows/backend-analitico.yml/badge.svg) ![Frontend web](https://github.com/PoolRamoss/farmagro/actions/workflows/web-frontend.yml/badge.svg) ![App móvil](https://github.com/PoolRamoss/farmagro/actions/workflows/movil.yml/badge.svg)

Sistema web de gestión para un negocio de **agroquímicos**: catálogo y tienda en línea para clientes, y un panel administrativo para controlar productos con sus lotes y vencimientos, proveedores, compras, ventas, entregas e indicadores de negocio. Incluye además una app móvil con navegación por rol.

> **Proyecto en equipo.** FARMAGRO se desarrolló de forma colaborativa. Este repositorio es una copia de portafolio del trabajo conjunto, con credenciales y datos reales reemplazados por valores de ejemplo. Ver [Mi participación](#mi-participación) y [Créditos](#créditos).

## Arquitectura

Persistencia políglota: cada motor guarda el tipo de dato para el que es más adecuado.

```
   ┌────────────────┐      ┌────────────────┐
   │  Frontend web  │      │  App móvil     │
   │  React + Vite  │      │  Expo / RN     │
   └───────┬────────┘      └───────┬────────┘
           │  /api/v1              │  /api/v1
           ▼                       ▼
   ┌─────────────────────────────────────────┐        ┌────────────────────┐
   │  Backend funcional (Spring WebFlux)     │        │  Backend analítico │
   │  autenticación, CRUD, compras, ventas   │        │  Flask + Pandas    │
   └───────┬───────────────────────┬─────────┘        │  /api/v1/analytics │
           │                       │                  └───────┬──────┬─────┘
           ▼                       ▼                          │      │
   ┌────────────────┐      ┌────────────────┐                 │      │
   │ MongoDB Atlas  │      │  SQL Server    │◄────────────────┘      │
   │ personas,      │◄─────┤ compras, ventas│                        │
   │ proveedores,   │      │ y entregas     │                        │
   │ productos      │◄───────────────────────────────────────────────┘
   └────────────────┘      └────────────────┘
```

- **MongoDB** (Atlas en producción, contenedor en local): datos maestros con documentos embebidos (productos → presentaciones → lotes).
- **SQL Server**: núcleo transaccional (compras, ventas, detalles y entregas) y ubigeo.
- Las tablas SQL referencian a MongoDB con columnas `mongo_id_*`, sin clave foránea real.
- El **backend funcional** escribe y lee; el **analítico** solo lee y calcula indicadores.

## Tecnologías

| Componente | Stack |
|---|---|
| Frontend web | React 18, TypeScript, Vite, React Router, Zustand, Vitest, Nginx |
| App móvil | Expo SDK 57, Expo Router, React Native, TypeScript, Jest |
| Backend funcional | Java 25, Spring Boot 3.5, WebFlux, R2DBC, Spring Data MongoDB Reactive, OpenAPI |
| Backend analítico | Python, Flask, Pandas, PyMongo, pymssql, Gunicorn, pytest |
| Bases de datos | SQL Server 2022, MongoDB 7 |
| Contenedores | Docker, Docker Compose |

## Estructura del repositorio

```
farmagro/
├── web-frontend/       Tienda y panel administrativo (React)     → README propio
├── movil/              App móvil por roles (Expo)                → README propio
├── backend-funcional/  API de negocio (Spring WebFlux)           → README propio
├── backend-analitico/  API de indicadores (Flask + Pandas)       → README propio
└── database/           Scripts SQL Server y MongoDB + Docker     → README propio
```

## Cómo levantarlo con Docker

Un solo `docker-compose.yml` levanta todo el sistema: SQL Server y MongoDB con datos de ejemplo, los dos backends y la web.

```bash
git clone https://github.com/PoolRamoss/farmagro.git
cd farmagro
cp .env.example .env        # define las contraseñas de las bases de datos
docker compose up --build
```

Cuando termine de arrancar (la primera vez descarga unas imágenes grandes), abre **http://localhost:3000**. La web hace de proxy hacia ambos backends, así que no hace falta publicar más puertos. Swagger queda en `/swagger-ui.html` (API funcional) y `/docs` (API analítica).

**Usuarios de demostración:** `admin1@farmagro.pe` con contraseña `Demo1234!` (datos ficticios). El resto de roles (vendedor, almacenero, repartidor y cliente) usan la misma contraseña.

Las imágenes de producto se suben desde el panel de administración (Productos → editar) y se guardan en el volumen `uploads-data`, así que sobreviven a reiniciar los contenedores.

Para empezar de cero, con los datos de ejemplo recargados: `docker compose down -v`. Esto también borra las imágenes subidas. Si cambias las contraseñas del `.env` después de haber arrancado, necesitas ese mismo comando, porque las bases de datos conservan la contraseña con la que se crearon.

Para trabajar solo con las bases de datos, usa el `compose.yaml` de `database/`. La app móvil queda fuera del compose: se ejecuta con Expo (`cd movil && npm ci && npm start`). El detalle de cada componente está en el README de su carpeta.

## Mi participación

<!-- COMPLETAR: describe aquí qué partes del proyecto desarrollaste. Ideas:
- Módulos o pantallas que construiste (web, móvil o ambos)
- Endpoints, servicios o scripts de base de datos que escribiste
- Decisiones técnicas en las que participaste
- Pruebas, Docker o despliegue que tuviste a cargo
-->

_Pendiente de completar._

## Créditos

Proyecto desarrollado en equipo. Los nombres de los integrantes se añadirán con su consentimiento.

## Aviso

Todos los datos de ejemplo (personas, correos, documentos, teléfonos) son ficticios. Las credenciales y direcciones de infraestructura del proyecto original fueron reemplazadas por variables de entorno y valores de ejemplo.
