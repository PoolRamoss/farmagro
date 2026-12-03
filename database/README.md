# FARMAGRO · Base de datos

Persistencia políglota: **SQL Server 2022** para el núcleo transaccional y **MongoDB 7** para los datos maestros. Todos los datos de ejemplo son ficticios.

| Motor | Base | Contenido | Script |
|---|---|---|---|
| SQL Server | `FARMAGRO_SA` | `UBIGEO`, `PURCHASES`, `PURCHASE_DETAILS`, `SALES`, `SALE_DETAILS`, `DELIVERIES` | `sqlserver/farmagro_sqlserver.sql` |
| MongoDB | `farmagro_s4` | `person`, `suppliers`, `products` (con presentaciones y lotes embebidos) | `mongodb/farmagro_mongodb.js` |

Las tablas de SQL Server referencian a MongoDB con columnas `mongo_id_*` (`PER001`, `SUP001`, `PRD001`...), sin clave foránea real: la integridad se mantiene en la aplicación.

## Levantar con Docker

```bash
cp .env.example .env     # define las contraseñas
docker compose up -d
```

`sqlserver-init` y `mongodb-init` cargan los datos de ejemplo una vez y terminan. Para recargarlos: `docker compose run --rm sqlserver-init` o `mongodb-init`.

Conexión desde los backends en tu máquina:

```
SQL Server  r2dbc:mssql://localhost:1433/FARMAGRO_SA   usuario: sa
MongoDB     mongodb://root:<MONGO_ADMIN_PASSWORD>@localhost:27017/farmagro_s4?authSource=admin
```

## Carga manual

```bash
sqlcmd -S localhost -U sa -P '<password>' -C -i sqlserver/farmagro_sqlserver.sql
mongosh "mongodb://root:<password>@localhost:27017/admin" --file mongodb/farmagro_mongodb.js
```

> Ambos scripts son destructivos: recrean la base de datos o las colecciones.

## Usuarios de demostración

Todos los usuarios del seed comparten la contraseña ficticia `Demo1234!` (hash BCrypt). Cuentas de administrador: `admin1@farmagro.pe`, `admin2@farmagro.pe` y `admin3@farmagro.pe`.
