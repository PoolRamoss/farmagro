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

Cada componente trae su `Dockerfile`, y las bases de datos su propio `compose.yaml`.

**1 · Bases de datos** (SQL Server + MongoDB con datos de ejemplo):

```bash
cd database
cp .env.example .env        # define las contraseñas
docker compose up -d
```

**2 · Backends**: copia el `.env.example` de cada uno a `.env`, apunta a las bases de datos y construye:

```bash
docker build -t farmagro-backend  backend-funcional
docker build -t farmagro-analitico backend-analitico
docker run -d --env-file backend-funcional/.env -p 8080:8080 farmagro-backend
docker run -d --env-file backend-analitico/.env -p 8000:8000 farmagro-analitico
```

**3 · Frontend web**:

```bash
docker build -t farmagro-web web-frontend
docker run -d -p 3000:8080 \
  -e BACKEND_UPSTREAM=http://host.docker.internal:8080 \
  -e ANALYTICS_UPSTREAM=http://host.docker.internal:8000 farmagro-web
```

La app móvil se ejecuta con Expo (`cd movil && npm ci && npm start`). El detalle de cada paso está en el README de su carpeta.

**Usuarios de demostración:** `admin1@farmagro.pe` con contraseña `Demo1234!` (datos ficticios).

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
