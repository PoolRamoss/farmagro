# FARMAGRO · Backend analítico

API de solo lectura que calcula indicadores y reportes de negocio combinando MongoDB (personas, productos, proveedores) y SQL Server (ventas, compras, entregas).

## Tecnologías

- Python 3.12 · Flask 3 · Gunicorn
- Pandas para el cálculo de indicadores
- PyMongo y pymssql
- Swagger UI con Flasgger y métricas con prometheus-client
- pytest

## Estructura

```
app/
├── config/         Ajustes y valores por defecto
├── database/       Conexiones a MongoDB y SQL Server
├── repositories/   Acceso a datos (Mongo y SQL)
├── services/       Cálculo de indicadores (analytics/)
├── routes/         Endpoints: ventas, compras, entregas, productos, personas, proveedores
├── schemas/        Esquemas de respuesta
├── models/         Enumeraciones del dominio
└── utils/
tests/              Pruebas unitarias
```

## Requisitos

Requiere **Python 3.12**. Con versiones más recientes, como la 3.14, `pandas` se cierra con un error de segmentación y `pymssql` no llega a compilar. La imagen Docker ya usa 3.12.

## Configuración

Copia `.env.example` a `.env` y completa los valores (`MONGODB_URI`, `MONGODB_DATABASE`, `SQLSERVER_*`, `APP_PORT`).

## Ejecución local

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python -m app.main            # desarrollo
# o, como en producción:
gunicorn app.main:app --bind 0.0.0.0:8000
```

Las rutas cuelgan de `/api/v1/analytics` y la documentación interactiva (Swagger) queda en `http://localhost:8000/docs`.

## Pruebas y Docker

```bash
pytest
docker build -t farmagro-analitico .
docker run --env-file .env -p 8000:8000 farmagro-analitico
```
