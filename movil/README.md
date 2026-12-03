# FARMAGRO · App móvil

Aplicación móvil de FARMAGRO con navegación por rol (administrador, vendedor, almacén, repartidor y cliente): ventas, compras y recepción, entregas, productos, proveedores, reportes y notificaciones.

## Tecnologías

Expo SDK 57 · Expo Router · React Native 0.86 · React 19 · TypeScript · Zustand · Axios · Jest

## Estructura

```
app/           Rutas (Expo Router), con pestañas por rol en (tabs)/
features/      Módulos de dominio: auth, sales, purchases, deliveries, products, suppliers,
               persons, reports, dashboard, notifications, profile, locations
components/    Componentes de interfaz reutilizables
services/      Cliente HTTP y servicios por recurso
store/         Estado global (Zustand)
__tests__/     Pruebas
```

## Ejecución local

Requiere Node 20+ y el backend funcional en marcha.

```bash
cp .env.example .env     # ajusta EXPO_PUBLIC_API_URL según tu dispositivo
npm ci
npm start                # Expo en el puerto 8082
```

`EXPO_PUBLIC_API_URL`: usa `http://10.0.2.2:8080/api/v1` en el emulador de Android, `http://<IP_LAN>:8080/api/v1` en un dispositivo físico y `http://localhost:8080/api/v1` en web/iOS.

## Scripts

| Comando | Acción |
|---|---|
| `npm run lint` | ESLint |
| `npm run typecheck` | Comprobación de tipos |
| `npm test` | Pruebas con Jest |
| `npm run check` | Lint + tipos + pruebas |
| `npm run check:expo` | Verifica la compatibilidad de dependencias con el SDK |
