# Rolling Grand Hotel — Backend (API REST)

API REST para la gestión integral y reserva online de habitaciones de **Rolling Grand Hotel**, desarrollada con **Node.js**, **Express 5** y **MongoDB (Mongoose)** como Proyecto Final Full Stack MERN de **RollingCode School**.

---

## Enlaces del Proyecto

- **API en Producción (Render):** https://hotelrolling-backend.onrender.com
- **Health Check:** https://hotelrolling-backend.onrender.com/api/health
- **Aplicación Frontend (Vercel):** https://hotelrolling-frontend.vercel.app
- **Repositorio Backend:** https://github.com/francotrivio321/Hotelrolling_backend
- **Repositorio Frontend:** https://github.com/francotrivio321/Hotelrolling_frontend

---

## Stack Tecnológico

| Tecnología | Versión | Uso principal |
|---|---|---|
| Node.js (ESM) | `>= 20` | Entorno de ejecución JavaScript (`"type": "module"`) |
| Express | `^5.1.0` | Servidor HTTP, enrutamiento y manejo global de errores |
| MongoDB / Mongoose | `^8.13.2` | Base de datos NoSQL (Atlas o local) y modelado ODM |
| JSON Web Token (`jsonwebtoken`) | `^9.0.2` | Autenticación por token JWT en cookie `HttpOnly` |
| `bcryptjs` | `^3.0.2` | Hash seguro de contraseñas |
| `express-validator` | `^7.2.1` | Validación de parámetros, body y ObjectIds |
| `multer` + `cloudinary` | `^1.4.5-lts.2` / `^2.6.0` | Carga de imágenes con fallback automático a `/uploads` |
| `nodemailer` | `^6.10.0` | Envío de correos de verificación y contacto (con modo simulado) |
| `mercadopago` | `^3.7.0` | Pagos online de reservas con Checkout Pro y webhook |
| `cors` + `cookie-parser` | `^2.8.5` / `^1.4.7` | Políticas CORS con credenciales y lectura de cookies |
| `mongodb-memory-server` | `12.0.0-beta.1` | Base MongoDB temporal en memoria para el modo demo (`dev:demo`) |

---

## Funcionalidades Principales

- **Autenticación y control de roles:** registro con validaciones estrictas, verificación opcional de cuenta por código, login con cookie JWT `HttpOnly` (`Secure` + `SameSite=None` en producción), bloqueo de cuentas suspendidas (`403`) y middlewares `autenticador` / `esAdmin`.
- **CRUD de habitaciones y disponibilidad:** alta/edición con carga de imágenes (`multipart/form-data` en Cloudinary o almacenamiento local `/uploads`), búsqueda por texto/número, filtro por tipo, paginación y verificación de disponibilidad por rango de fechas (`fechaEntrada` / `fechaSalida`).
- **Reservas con control anti-solapamiento (`HTTP 409`):** validación de fechas, cálculo automático de noches y precio total, bloqueo de cruces contra reservas activas (`confirmada` o `pendiente`), consulta de historial propio y gestión administrativa.
- **Pagos online con Mercado Pago (Checkout Pro):** generación de preferencia de pago, confirmación automática de reserva (`pendiente` → `confirmada`) al verificar el pago o recibir notificación vía webhook (`POST /api/reservas/pago/webhook`). El servidor inicia normalmente incluso si `MP_ACCESS_TOKEN` no está configurado.
- **Módulo de contacto:** registro público de consultas y listado restringido a administradores.
- **Contrato de errores HTTP unificado y 404 real:** todas las respuestas de error (`400`, `401`, `403`, `404`, `409`, `500`) siguen la estructura `{ codigo, titulo, mensaje, solucion, detalles? }`.

---

## Requisitos Previos

- **Node.js** `>= 20` (necesario para la bandera nativa `--env-file=.env` y `--watch`)
- **npm** `>= 10` (o **pnpm** `>= 9`)
- Una instancia de **MongoDB Atlas** o MongoDB local *(opcional si usás el modo demo en memoria `npm run dev:demo`)*

---

## Instalación y Puesta en Marcha (< 5 minutos)

### Opción A — Configuración estándar (MongoDB Atlas / local)

1. **Clonar el repositorio e ingresar a la carpeta:**
   ```bash
   git clone https://github.com/francotrivio321/Hotelrolling_backend.git
   cd Hotelrolling_backend
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno:**
   Copiá el archivo de plantilla `.env.example` a `.env`:
   ```bash
   cp .env.example .env
   ```

   Completá los valores en `.env` (ver tabla de variables más abajo).

4. **Cargar datos iniciales (seed):**
   ```bash
   npm run seed
   ```
   Crea los 2 usuarios demo (`admin` y `cliente`) y 6 habitaciones iniciales solo si todavía no existen en la base de datos.

5. **Iniciar el servidor en desarrollo:**
   ```bash
   npm run dev
   ```
   La API queda operativa en `http://localhost:3001` (verificable en `GET http://localhost:3001/api/health`).

### Opción B — Arranque rápido sin MongoDB (Modo Demo)

Si querés probar la API de inmediato sin configurar Atlas ni `.env`:

```bash
npm install
npm run dev:demo
```

Levanta una instancia temporal de **MongoDB en memoria**, ejecuta el seed automáticamente (2 usuarios + 6 habitaciones) y expone el servidor en `http://localhost:3002` *(o el `PORT` que definas)*.

---

## Variables de Entorno (`.env`)

| Variable | Requerida | Ejemplo / Defecto | Descripción |
|---|---|---|---|
| `PORT` | No | `3001` | Puerto de escucha del servidor HTTP (`3002` en `dev:demo`) |
| `MONGO_URI` | Sí *(excepto `dev:demo`)* | `mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/rolling_grand_hotel` | Cadena de conexión a MongoDB Atlas o local |
| `JWT_SECRET` | Sí | *(cadena aleatoria >= 32 caracteres)* | Clave secreta para firmar y verificar los tokens JWT |
| `NODE_ENV` | No | `desarrollo` / `produccion` | En `produccion` activa cookies `Secure` y `SameSite=None` |
| `CORS_ORIGINS` | No | `http://localhost:5173,http://localhost:5174` | Lista de orígenes autorizados separados por coma |
| `FRONTEND_URL` | Opcional *(Mercado Pago)* | `http://localhost:5173` | URL base del frontend para `back_urls` y `auto_return` de Checkout Pro |
| `MP_ACCESS_TOKEN` | Opcional *(Mercado Pago)* | `TEST-...` | Access Token de prueba/producción de Mercado Pago Developers |
| `REQUIRE_EMAIL_VERIFICATION` | No | `false` | Poner en `true` para exigir verificación por código vía SMTP |
| `SMTP_HOST` | Opcional | `sandbox.smtp.mailtrap.io` | Host del servidor SMTP (si falta, los correos se simulan en consola) |
| `SMTP_PORT` | Opcional | `2525` | Puerto del servidor SMTP |
| `SMTP_USER` | Opcional | *(usuario SMTP)* | Credencial de usuario SMTP |
| `SMTP_PASS` | Opcional | *(clave SMTP)* | Credencial de contraseña SMTP |
| `CLOUDINARY_CLOUD_NAME` | Opcional | *(cloud name)* | Nombre de cuenta Cloudinary (si falta, guarda imágenes en `/uploads`) |
| `CLOUDINARY_API_KEY` | Opcional | *(api key)* | API Key de Cloudinary |
| `CLOUDINARY_API_SECRET` | Opcional | *(api secret)* | API Secret de Cloudinary |

---

## Scripts Disponibles

| Script | Comando | Descripción |
|---|---|---|
| `dev` | `npm run dev` | Inicia el servidor con recarga automática (`--watch`) cargando `.env` |
| `start` | `npm start` | Inicia el servidor en modo producción (`node index.js`) |
| `seed` | `npm run seed` | Carga los 2 usuarios demo y 6 habitaciones iniciales sin duplicar registros |
| `dev:demo` | `npm run dev:demo` | Levanta MongoDB en memoria con seed precargado para pruebas sin Atlas |

---

## Credenciales Demo (Seed)

Al ejecutar `npm run seed` (o `npm run dev:demo`) se crean las siguientes cuentas verificadas:

| Rol | Correo electrónico | Contraseña |
|---|---|---|
| **Administrador** | `admin@rollinghotel.com` | `Admin123!` |
| **Cliente** | `cliente@rollinghotel.com` | `Cliente123!` |

También se cargan 6 habitaciones iniciales (`#101` Simple, `#204` Doble, `#305` Suite, `#402` Familiar, `#501` Suite y `#601` Presidencial).

---

## Tabla de Endpoints

**URL base local:** `http://localhost:3001/api`  
**URL base producción:** `https://hotelrolling-backend.onrender.com/api`

### Estado de la API
| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/health` | Público | Verifica que la API esté activa (`200 OK`) |

### Usuarios y Autenticación (`/api/usuarios`)
| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| `POST` | `/usuarios/registro` | Público | Registra un nuevo cliente (valida contraseña segura y email único) |
| `POST` | `/usuarios/verificar` | Público | Verifica la cuenta con el código recibido por correo |
| `POST` | `/usuarios/reenviar-codigo` | Público | Genera y reenvía un nuevo código de verificación |
| `POST` | `/usuarios/login` | Público | Inicia sesión y emite la cookie JWT `HttpOnly` (`token`) |
| `POST` | `/usuarios/logout` | Público | Cierra sesión y limpia la cookie `token` |
| `GET` | `/usuarios/perfil` | Autenticado | Devuelve los datos del usuario autenticado actual |
| `GET` | `/usuarios` | Admin | Lista todos los usuarios registrados |
| `PUT` | `/usuarios/:id` | Admin | Edita nombre, email, teléfono, rol o estado de un usuario |
| `PATCH` | `/usuarios/:id/estado` | Admin | Cambia el estado (`activo` / `suspendido`) de un usuario |
| `DELETE` | `/usuarios/:id` | Admin | Elimina un usuario (bloquea la auto-eliminación del admin) |

### Habitaciones (`/api/habitaciones`)
| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/habitaciones` | Público | Lista habitaciones con filtros (`termino`, `tipo`, `disponible`, `fechaEntrada`, `fechaSalida`, `pagina`, `limite`) |
| `GET` | `/habitaciones/:id` | Público | Obtiene el detalle de una habitación y sus rangos de fechas ocupadas |
| `POST` | `/habitaciones` | Admin | Crea una habitación (`multipart/form-data` o JSON; sube foto a Cloudinary o `/uploads`) |
| `PUT` | `/habitaciones/:id` | Admin | Actualiza una habitación conservando su foto si no se envía una nueva |
| `DELETE` | `/habitaciones/:id` | Admin | Elimina una habitación por ID |

### Reservas y Pagos con Mercado Pago (`/api/reservas`)
| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/reservas/mis-reservas` | Autenticado | Lista las reservas del usuario autenticado |
| `POST` | `/reservas` | Autenticado | Crea una reserva en estado `pendiente` con control de solapamiento (`409`) |
| `GET` | `/reservas` | Admin | Lista todas las reservas del hotel |
| `PATCH` | `/reservas/:id/estado` | Autenticado / Admin | Cambia estado (`confirmada`, `pendiente`, `cancelada`; clientes solo cancelan las propias) |
| `DELETE` | `/reservas/:id` | Admin | Elimina una reserva por ID |
| `POST` | `/reservas/:id/pago` | Autenticado *(dueño)* | Crea una preferencia en Mercado Pago Checkout Pro y devuelve `{ urlPago }` |
| `POST` | `/reservas/:id/pago/verificar` | Autenticado / Admin | Consulta el pago en Mercado Pago y pasa la reserva a `confirmada` si está aprobado |
| `POST` | `/reservas/pago/webhook` | Público *(Mercado Pago)* | Recibe notificaciones automáticas de pago y actualiza la reserva tras verificar con la API de MP |

### Contacto (`/api/contacto`)
| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| `POST` | `/contacto` | Público | Envía y registra un mensaje de consulta desde el formulario de contacto |
| `GET` | `/contacto` | Admin | Lista los mensajes de contacto recibidos |

### Formato de Errores HTTP
Cualquier error o ruta inexistente bajo `/api/*` devuelve un JSON estandarizado:
```json
{
  "codigo": 404,
  "titulo": "Recurso no encontrado (404)",
  "mensaje": "La ruta solicitada (GET /api/ruta-inexistente) no existe en la API.",
  "solucion": "Verifica la URL o vuelve al inicio para navegar por las secciones disponibles."
}
```

---

## Colección de Postman y QA HTTP

El repositorio incluye una colección completa lista para importar en Postman:

- **Archivo:** [`docs/RollingHotel.postman_collection.json`](./docs/RollingHotel.postman_collection.json)
- **Contenido:** **53 requests** organizadas en 6 carpetas (*Estado de la API*, *Autenticación y registro*, *Habitaciones*, *Reservas*, *Contacto* y *Administración*) con tests automáticos cubriendo los códigos `200`, `201`, `400`, `401`, `403`, `404` y `409`.
- **Uso rápido:** importar el archivo en Postman, ajustar la variable de colección `baseUrl` (`http://localhost:3001/api` o `https://hotelrolling-backend.onrender.com/api`) y ejecutar con **Collection Runner**.

---

## Estructura del Proyecto

```text
backend/
├── docs/
│   └── RollingHotel.postman_collection.json   # Colección Postman (53 requests y tests QA)
├── public/
│   └── index.html                             # Página informativa raíz del servidor
├── src/
│   ├── config/
│   │   └── cloudinary.js                      # Configuración condicional de Cloudinary
│   ├── controllers/                           # Lógica de usuarios, habitaciones, reservas (+MP) y contacto
│   ├── database/
│   │   ├── db.js                              # Conexión Mongoose con fallback DNS para Atlas SRV
│   │   ├── demoServer.js                      # Servidor demo con MongoMemoryServer + seed
│   │   └── seed.js                            # Carga idempotente de usuarios y habitaciones demo
│   ├── middleware/                            # autenticador JWT, multer y validadores express-validator
│   ├── models/                                # Esquemas Mongoose: usuario, habitacion, reserva, contacto
│   ├── routes/                                # index.routes.js + routers por módulo
│   ├── server/
│   │   └── config.js                          # Clase Server (Express, CORS, cookies, estáticos)
│   └── utils/
│       ├── mailer.js                          # Servicio Nodemailer con modo simulado
│       ├── mercadoPago.js                     # Cliente Checkout Pro (preferencias y consulta de pagos)
│       ├── respuestasHttp.js                  # Helper de respuestas de error estandarizadas
│       └── subirImagen.js                     # Subida a Cloudinary con fallback a /uploads
├── .env.example                               # Plantilla de variables de entorno
├── index.js                                   # Punto de entrada, rutas /api, 404 y manejador global 500
└── package.json                               # Dependencias y scripts
```

---

## Despliegue en Render

1. Crear un **Web Service** en [Render](https://render.com) conectado al repositorio `Hotelrolling_backend`.
2. Configurar los comandos:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
3. Cargar las variables de entorno en **Environment**:
   - `MONGO_URI` (asegurando acceso de red en MongoDB Atlas, por ejemplo `0.0.0.0/0`)
   - `JWT_SECRET`
   - `NODE_ENV=produccion`
   - `CORS_ORIGINS=https://hotelrolling-frontend.vercel.app`
   - `FRONTEND_URL=https://hotelrolling-frontend.vercel.app`
   - `REQUIRE_EMAIL_VERIFICATION=false` *(o `true` junto con las variables `SMTP_*`)*
   - Opcionales: `CLOUDINARY_*` (para persistencia de fotos en la nube) y `MP_ACCESS_TOKEN` (para habilitar Checkout Pro de Mercado Pago).
4. Verificar el deploy en `GET https://hotelrolling-backend.onrender.com/api/health`.

---

## Equipo de Desarrollo

- **Mariano De Filippo** — Tech Lead
- **Franco Triviño** — Scrum Master
