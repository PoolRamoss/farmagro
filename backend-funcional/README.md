# FARMAGRO · Backend funcional

API REST reactiva con la lógica de negocio de FARMAGRO: autenticación, personas, proveedores, productos (presentaciones y lotes), compras, ventas y entregas.

## Tecnologías

- Java 25 · Spring Boot 3.5 · Spring WebFlux (programación reactiva)
- MongoDB (Spring Data MongoDB Reactive) para datos maestros: personas, proveedores y productos
- SQL Server (Spring Data R2DBC + r2dbc-mssql) para compras, ventas y entregas
- Apache POI y OpenPDF para exportar a Excel y PDF; importación masiva por CSV/Excel
- Springdoc OpenAPI (Swagger UI), Actuator y Micrometer/Prometheus
- Kafka (opcional) para eventos de negocio
- JUnit 5, Mockito y Reactor Test

## Estructura

```
src/main/java/com/farmagro/
├── config/       Configuración (R2DBC, paginación, eventos de negocio)
├── rest/         Controladores REST
├── service/      Interfaces y lógica de negocio (impl/)
├── repository/   Repositorios Mongo y SQL
├── model/        Documentos y entidades
├── dto/          Objetos de transferencia
└── util/         Utilidades
```

## Configuración

Copia `.env.example` a `.env` y completa los valores. La aplicación lee estas variables de entorno:

| Variable | Descripción |
|---|---|
| `SPRING_DATA_MONGODB_URI` | URI de conexión a MongoDB |
| `SPRING_DATA_MONGODB_DATABASE` | Base de datos (por defecto `farmagro_s4`) |
| `R2DBC_URL`, `R2DBC_USERNAME`, `R2DBC_PASSWORD` | Conexión a SQL Server |
| `SERVER_PORT` | Puerto HTTP (por defecto `8080`) |
| `KAFKA_BOOTSTRAP_SERVERS` | Vacío = eventos desactivados |

## Ejecución local

```bash
# 1. Levanta las bases de datos (ver ../database/README.md)
# 2. Exporta las variables y arranca
set -a; source .env; set +a
./mvnw spring-boot:run
```

- Swagger UI: `http://localhost:8080/swagger-ui.html`
- Salud: `http://localhost:8080/actuator/health`

## Pruebas y Docker

```bash
./mvnw test
docker build -t farmagro-backend .
docker run --env-file .env -p 8080:8080 farmagro-backend
```
