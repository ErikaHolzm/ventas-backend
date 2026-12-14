# Sistema de Ventas — Backend

API REST del [sistema de ventas](https://github.com/ErikaHolzm/ventas-frontend) para un local de comida rápida: usuarios con roles, productos por categoría, pedidos, cobros y reportes del día.

**[Demo en línea](https://ventas-frontend-nu.vercel.app)** · API: `https://ventas-backend.vercel.app`

## Tecnologías

Node.js, Express, MySQL (`mysql2`), JWT y bcrypt. En la demo, la base está en TiDB Cloud (compatible con MySQL) y la API en Vercel.

## Seguridad y roles

- Contraseñas hasheadas con bcrypt y exigencia de contraseña fuerte (8 caracteres, mayúscula, minúscula y número).
- Login con JWT; los middlewares `verificarToken` y `verificarRol` protegen cada ruta.
- Roles: **admin** (productos, usuarios, reportes), **cajero** (crear y cobrar pedidos) y **cocina** (cambiar el estado de los pedidos).
- Las cuentas de prueba de la demo no se pueden editar, desactivar ni cambiar de rol.

## Endpoints principales

| Método | Ruta | Rol |
| --- | --- | --- |
| POST | `/api/usuarios/login` | público |
| POST | `/api/usuarios` | público (registro, queda como cajero) |
| GET | `/api/productos/categoria/:id` | cualquiera con sesión |
| POST/PUT/PATCH | `/api/productos...` | admin |
| POST | `/api/pedidos` | cajero, admin |
| PUT | `/api/pedidos/:id/cobrar` | cajero, admin |
| PUT | `/api/pedidos/:id/estado` | cocina, admin |
| GET | `/api/pedidos/reportes/dia` | admin |

## Cómo correrlo

```bash
npm install
npm run dev        # http://localhost:3000
```

Variables en `.env`: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL` (`true` en la nube), `JWT_SECRET` y `JWT_EXPIRES`.

## Hallazgos de pruebas

| Caso probado | Resultado | Estado |
| --- | --- | --- |
| Reporte del día después de las 21 h | Salía vacío y con la fecha de mañana: el servidor en la nube usa hora UTC | Corregido: la base y las fechas usan hora de Uruguay |
| Desactivar o cambiar el rol de una cuenta de prueba | Cualquiera podía dejar la demo sin usuarios para probar | Corregido: responde 403 |
| Conectar con la base en la nube | Faltaban el puerto y la conexión cifrada | Corregido: `DB_PORT` y `DB_SSL` |
