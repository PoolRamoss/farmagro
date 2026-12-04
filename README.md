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
   │ MongoDB        │      │  SQL Server    │◄────────────────┘      │
   │ personas,      │◄─────┤ compras, ventas│                        │
   │ proveedores,   │      │ y entregas     │                        │
   │ productos      │◄───────────────────────────────────────────────┘
   └────────────────┘      └────────────────┘
```

- **MongoDB** (contenedor local): datos maestros con documentos embebidos (productos → presentaciones → lotes).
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

## Probar la demo

Un solo `docker-compose.yml` levanta todo el sistema con datos de ejemplo ya cargados: SQL Server, MongoDB, los dos backends y la web. Solo necesitas [Docker](https://docs.docker.com/get-docker/) con Compose.

```bash
git clone https://github.com/PoolRamoss/farmagro.git
cd farmagro
cp .env.example .env        # contraseñas locales de las bases de datos (puedes dejarlas como están)
docker compose up --build
```

La primera vez descarga imágenes grandes (más de 1 GB) y tarda unos minutos. Cuando los contenedores estén arriba, abre **http://localhost:3000**.

### Usuarios de demostración

Todos usan la contraseña **`Demo1234!`** (datos ficticios). Entra en **http://localhost:3000/login**; cada rol ve las pantallas que le corresponden.

| Rol | Correo | Qué puede hacer |
|---|---|---|
| Administrador | `admin1@farmagro.pe` | Todo: personas, productos (con imágenes), proveedores, compras, ventas, entregas, inventario y analítica |
| Vendedor | `m.soto@farmagro.pe` | Registrar ventas y consultar clientes |
| Almacenero | `c.huanca@farmagro.pe` | Inventario, alertas de stock y vencimiento, recepción de compras |
| Repartidor | `f.condori@farmagro.pe` | Ver sus entregas y marcarlas como en camino o entregadas |
| Cliente | `s.arteaga@gmail.com` | Catálogo, carrito, compra en línea y seguimiento en *Mi cuenta* |

También puedes crear una cuenta de cliente desde **Crear cuenta** en la tienda. Hay más usuarios de cada rol en el seed (`database/mongodb/farmagro_mongodb.js`), todos con la misma contraseña.

### Qué probar

1. Entra como **cliente**, añade productos al carrito y finaliza la compra; luego revisa el pedido en *Mi cuenta*.
2. Entra como **administrador** y busca ese pedido en *Ventas*; márcalo como pagado y revisa su *Entrega*.
3. En *Productos → editar*, sube una imagen desde tu ordenador: aparece en la tabla y en la tienda.
4. Abre *Analytics* para ver los indicadores de ventas, compras, inventario y entregas.

Otras direcciones útiles: `http://localhost:3000/swagger-ui.html` (API funcional) y `http://localhost:3000/docs` (API analítica).

### App móvil

La app móvil no va en el compose: se ejecuta con Expo apuntando a la web del compose, que hace de proxy hacia la API. Con la demo levantada:

```bash
cd movil
npm ci
EXPO_PUBLIC_API_URL=http://localhost:3000/api/v1 npx expo start --web
```

Se abre en el navegador (activa la vista de móvil de las herramientas de desarrollo para ver el diseño real). Los mismos usuarios de la tabla anterior sirven aquí, y cada rol ve su propia barra de pestañas. Para probarla en un teléfono con Expo Go, cambia `localhost` por la IP de tu ordenador en la red local.

### Detener o reiniciar

- `docker compose down` detiene todo y conserva los datos y las imágenes subidas.
- `docker compose down -v` borra los volúmenes: la próxima vez arranca de cero con los datos de ejemplo recargados. Si cambias las contraseñas del `.env` después de haber arrancado, necesitas este comando, porque las bases de datos conservan la contraseña con la que se crearon.

Para trabajar solo con las bases de datos, usa el `compose.yaml` de `database/`. El detalle de cada componente está en el README de su carpeta.

## Capturas

**Web: panel de administración y tienda**

| | |
|---|---|
| ![Inicio de sesión](docs/capturas/01-login.png) | ![Panel de administración](docs/capturas/02-panel.png) |
| ![Productos](docs/capturas/03-productos.png) | ![Ventas](docs/capturas/04-ventas.png) |
| ![Entregas](docs/capturas/05-entregas.png) | ![Analítica](docs/capturas/06-analitica.png) |
| ![Tienda en línea](docs/capturas/07-tienda.png) | |

**App móvil, una vista por rol**

<p>
  <img src="docs/capturas/movil-admin-panel.png" width="19%" alt="Administrador: panel" />
  <img src="docs/capturas/movil-vendedor-nueva-venta.png" width="19%" alt="Vendedor: nueva venta" />
  <img src="docs/capturas/movil-almacenero-inventario.png" width="19%" alt="Almacenero: inventario" />
  <img src="docs/capturas/movil-repartidor-entregas.png" width="19%" alt="Repartidor: entregas" />
  <img src="docs/capturas/movil-cliente-catalogo.png" width="19%" alt="Cliente: catálogo" />
</p>

## Mi participación

FARMAGRO se construyó en equipo. En este repositorio me encargué de convertirlo en un producto que cualquiera pueda clonar y probar:

- **Integración de punta a punta.** Puse a trabajar juntos los cinco componentes (web, móvil, API funcional, API analítica y las dos bases de datos) y corregí los problemas que solo aparecen al combinarlos: puertos, roles, conexiones a las bases de datos y arranque ordenado de los servicios.
- **Docker.** Escribí el `docker-compose.yml` que levanta todo con un solo comando, con proxy Nginx hacia ambas APIs, comprobaciones de salud y carga automática de los datos de ejemplo en SQL Server y MongoDB.
- **Datos de demostración.** Reconstruí el seed de las dos bases, con usuarios ficticios para cada rol y contraseñas válidas, y corregí inconsistencias entre estados y fechas de borrado en compras, ventas y entregas.
- **Carga de imágenes de producto.** Añadí el endpoint de subida y borrado (validación por contenido, límite de tamaño, reemplazo seguro del archivo anterior), el campo en el panel de administración y su persistencia en un volumen de Docker.
- **Mejoras de interfaz.** *Mi cuenta* muestra los nombres de los productos en lugar de sus códigos, y la app móvil resuelve las imágenes subidas, muestra las categorías en español y ya no corta importes ni etiquetas.
- **Calidad.** Integración continua con GitHub Actions para los cuatro componentes (cerca de 1 000 pruebas automatizadas) y pruebas de punta a punta en navegador de todos los roles.

## Créditos

Proyecto desarrollado en equipo por:

- Gregori Ormeño
- Deybi Payco
- Erick Ramos ([@PoolRamoss](https://github.com/PoolRamoss))

## Aviso

Todos los datos de ejemplo (personas, correos, documentos, teléfonos) son ficticios. Las credenciales y direcciones de infraestructura del proyecto original fueron reemplazadas por variables de entorno y valores de ejemplo.
