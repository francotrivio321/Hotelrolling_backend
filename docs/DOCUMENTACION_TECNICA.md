# Documentación Técnica — Rolling Grand Hotel

**Proyecto Final Full Stack — RollingCode School**
Equipo: Mariano De Filippo (Tech Lead) · Franco Triviño (Scrum Master)
Diciembre 2026

---

## 1. Objetivo del sistema

Rolling Grand Hotel es una aplicación web MERN para gestionar las reservas de un hotel. Tiene tres tipos de usuario:

1. **Visitante:** recorre el sitio (inicio, galería, quiénes somos), consulta el catálogo de habitaciones filtrando por tipo y por fechas libres, y envía consultas desde Contacto.
2. **Cliente registrado:** inicia sesión, reserva habitaciones con control de disponibilidad real, paga la reserva con Mercado Pago y gestiona su historial en **Mis Reservas**.
3. **Administrador:** gestiona habitaciones (alta con foto, edición, temporada disponible y baja), usuarios (edición, suspensión y baja) y todas las reservas del hotel.

---

## 2. Arquitectura

```text
+-------------------------------+                              +-------------------------------+
| FRONTEND · SPA React          |  Axios + cookie (HTTPS) ---> | BACKEND · API REST            |
| React 19 + Vite 6 + Tailwind  | <--- JSON + códigos HTTP     | Node.js + Express 5           |
| Deploy: Vercel                |                              | Deploy: Render                |
+-------------------------------+                              +---------------+---------------+
                                                                              |
                                        +------------------+------------------+
                                        |                  |                  |
                                +-------v-------+  +-------v-------+  +-------v-------+
                                | MongoDB Atlas |  | Cloudinary    |  | Mercado Pago  |
                                | (Mongoose 8)  |  | (fotos)       |  | Checkout Pro  |
                                +---------------+  +---------------+  +---------------+
```

- **Dos repositorios separados:** `Hotelrolling_backend` (API, reglas de negocio, persistencia y autenticación) y `Hotelrolling_frontend` (SPA responsiva que consume la API).
- **Comunicación:** el frontend usa una única instancia de Axios (`src/helpers/api.js`) con `withCredentials: true`, así el navegador envía la cookie de sesión en cada pedido. En local la URL base sale de `VITE_API_URL` (por defecto `http://localhost:3001/api`). En Vercel se usa `/api`: `vercel.json` hace de proxy hacia Render, de modo que el navegador habla con un solo dominio.
- **Backend en capas:** `routes` → `middleware` (autenticación, rol, validaciones, Multer) → `controllers` → `models` (Mongoose). Las utilidades comunes están en `src/utils` (respuestas HTTP, correo, subida de imágenes y Mercado Pago).

### Producción

| Componente | URL |
| :--- | :--- |
| Frontend (Vercel) | https://hotelrolling-frontend.vercel.app |
| API (Render) | https://hotelrolling-backend.onrender.com/api |
| API vía proxy de Vercel (la que usa el frontend) | https://hotelrolling-frontend.vercel.app/api |
| Health check | https://hotelrolling-backend.onrender.com/api/health |

---

## 3. Tecnologías

| Capa | Tecnología | Uso |
| :--- | :--- | :--- |
| Backend | Express 5 | Servidor HTTP, enrutamiento y manejo global de errores |
| Backend | Mongoose 8 | Modelos, validaciones de esquema y consultas a MongoDB |
| Backend | jsonwebtoken + cookie-parser | Sesión con JWT en cookie `httpOnly` |
| Backend | bcryptjs | Hash de contraseñas |
| Backend | express-validator | Validación de cada pedido antes del controlador |
| Backend | Multer + Cloudinary | Subida de fotos de habitaciones (JPG, PNG o WebP, hasta 2 MB) |
| Backend | Nodemailer | Código de verificación de cuenta por correo (opcional) |
| Backend | mercadopago (SDK 3) | Preferencias de pago y consulta de pagos |
| Frontend | React 19 + Vite 6 | SPA y servidor de desarrollo |
| Frontend | Tailwind CSS v4 | Estilos responsivos |
| Frontend | react-router 7 | Rutas públicas, de cliente y de administrador |
| Frontend | react-hook-form | Formularios con validación por campo |
| Frontend | Axios | Cliente HTTP con cookies |
| Frontend | SweetAlert2 + lucide-react | Avisos y confirmaciones, e íconos |

---

## 4. Modelo de datos (MongoDB)

Todas las colecciones tienen `createdAt` y `updatedAt` automáticos (`timestamps`).

### 4.1. `usuarios`

| Campo | Tipo | Reglas |
| :--- | :--- | :--- |
| `nombre` | String | Obligatorio, 3 a 100 caracteres |
| `email` | String | Obligatorio, único, en minúsculas, formato válido |
| `password` | String | 8 a 18 caracteres con mayúscula, minúscula, número y símbolo. Se guarda con hash bcrypt (10 rondas) en `pre("save")` |
| `telefono` | String | Opcional, hasta 30 caracteres |
| `rol` | String | `admin` o `cliente` (por defecto `cliente`) |
| `estado` | String | `activo` o `suspendido` (por defecto `activo`) |
| `isVerified` | Boolean | Cuenta verificada por correo |
| `verificationCode` / `verificationExpires` | String / Date | Código de verificación y su vencimiento |

### 4.2. `habitaciones`

| Campo | Tipo | Reglas |
| :--- | :--- | :--- |
| `numero` | Number | Obligatorio, único, de 1 a 9999 |
| `nombre` | String | Obligatorio, 4 a 100 caracteres |
| `tipo` | String | `Simple`, `Doble`, `Suite`, `Familiar` o `Presidencial` |
| `precio` | Number | Precio por noche, de $50 a $5.000.000 |
| `capacidad` | Number | De 1 a 10 huéspedes |
| `descripcion` | String | Obligatoria, 10 a 600 caracteres |
| `servicios` | [String] | Comodidades incluidas |
| `imagen` | String | URL de imagen válida (Cloudinary, Unsplash, Pexels, `/images/...` o archivo de imagen) |
| `disponible` | Boolean | Habilitada para reservar (por defecto `true`) |
| `fechaInicioDisponible` / `fechaFinDisponible` | Date | Temporada en la que se puede reservar |

### 4.3. `reservas`

| Campo | Tipo | Reglas |
| :--- | :--- | :--- |
| `usuario` | ObjectId → Usuario | Obligatorio |
| `habitacion` | ObjectId → Habitacion | Obligatorio |
| `fechaEntrada` / `fechaSalida` | Date | Entrada desde hoy; salida posterior a la entrada |
| `huespedes` | Number | De 1 a la capacidad de la habitación |
| `noches` | Number | Lo calcula el servidor |
| `precioTotal` | Number | Lo calcula el servidor: `noches × precio` |
| `estado` | String | `pendiente` (por defecto), `confirmada` o `cancelada` |
| `comentarios` | String | Opcional, hasta 300 caracteres |
| `pago.estado` | String | `sin_pagar` (por defecto), `en_proceso`, `aprobado` o `rechazado` |
| `pago.preferenciaId` / `pago.pagoId` / `pago.fechaPago` | String / String / Date | Datos del cobro en Mercado Pago |

### 4.4. `contactos`

Guarda `nombre` (3 a 100), `email`, `asunto` (4 a 120), `mensaje` (10 a 1000) y `leido` (por defecto `false`).

---

## 5. Seguridad, autenticación y roles

- **Contraseñas:** se guardan con hash bcrypt y nunca se devuelven en las respuestas.
- **Sesión con JWT en cookie `httpOnly`:** al iniciar sesión, el servidor firma un token con el id y el rol del usuario (vence en 24 horas) y lo guarda en la cookie `token`. JavaScript no puede leerla, lo que protege contra XSS. En producción la cookie es `secure` y `sameSite: "none"`. Además, el frontend llama a la API a través del proxy `/api` de Vercel: la cookie queda en el mismo dominio que la página, así que los navegadores que bloquean cookies de terceros (Safari, Brave, modo incógnito) no la descartan.
- **Middleware `autenticador`:** valida el token, busca al usuario y bloquea cuentas inexistentes (401) o suspendidas (403). `esAdmin` exige rol de administrador (403).
- **CORS con lista blanca:** solo acepta los orígenes de `CORS_ORIGINS`, con credenciales.
- **Protección del administrador:** no puede suspenderse, eliminarse ni quitarse el rol a sí mismo. Las cuentas de administrador no pueden reservar.
- **Rutas protegidas en el frontend:** `ProtectorUsuario` cuida `/mis-reservas` y `ProtectorAdmin` cuida `/administrador/*`. Al cargar la app, la sesión se recupera desde `GET /api/usuarios/perfil`.
- **Secretos fuera de Git:** `MONGO_URI`, `JWT_SECRET`, las claves de Cloudinary, SMTP y Mercado Pago viven en `.env` (local) y en las variables de entorno de Render. Los repos solo incluyen `.env.example`.

---

## 6. Reservas: disponibilidad y control de solapamiento

Al crear una reserva (`POST /api/reservas`) el backend comprueba, en orden:

1. Que quien reserva sea cliente (403 si es administrador).
2. Que la habitación exista (404) y esté habilitada (400).
3. Que los huéspedes no superen la capacidad (400).
4. Que las fechas estén dentro de la temporada de la habitación (400).
5. **Que no se cruce con otra reserva activa** (no cancelada) de la misma habitación:

```js
fechaEntrada < nuevaSalida && fechaSalida > nuevaEntrada
```

Si hay cruce responde **409 Conflict** con las fechas ocupadas. El día de salida queda libre para el siguiente huésped. Si dos pedidos simultáneos pasan el control a la vez, se conserva la reserva creada primero y la otra recibe 409.

El servidor calcula `noches` y `precioTotal`: no se confía en lo que envía el navegador. El catálogo usa la misma regla: con `fechaEntrada` y `fechaSalida` en la consulta, `GET /api/habitaciones` devuelve solo las habitaciones libres en ese rango. El detalle de una habitación devuelve también sus fechas ya reservadas, para marcarlas en el calendario.

**Cancelar y reactivar:** el cliente solo puede cancelar sus propias reservas, y solo si la estadía no terminó. El administrador puede cambiar cualquier estado; reactivar una reserva cancelada vuelve a comprobar que la habitación exista y que las fechas sigan libres (409 si no). Una habitación con reservas activas a futuro no se puede eliminar (409).

---

## 7. Pago con Mercado Pago (Checkout Pro)

El pago se integró con **Checkout Pro** en modo prueba, usando cuentas de prueba de Mercado Pago Developers.

**Flujo:**

1. El cliente reserva y la reserva queda **`pendiente`**, con `pago.estado = sin_pagar`.
2. Elige **Pagar con Mercado Pago** (al reservar o después, desde Mis Reservas). El backend crea una *preferencia* con el monto total en ARS y el id de la reserva como `external_reference`, y devuelve la URL de pago.
3. El navegador va al checkout de Mercado Pago y el cliente paga.
4. Mercado Pago lo devuelve a **Mis Reservas**. El frontend pide al backend que verifique el pago: el backend lo consulta directamente a Mercado Pago, sin confiar en los parámetros de la URL.
5. Si el pago está **aprobado**, corresponde a esa reserva, está en ARS y cubre el total, la reserva pasa a **`confirmada`**.
6. En producción, Mercado Pago también avisa por **webhook** (`POST /api/reservas/pago/webhook`), así la reserva se confirma aunque el cliente no vuelva al sitio.

Si el cliente no paga en el momento, el botón **Pagar con Mercado Pago** sigue disponible en Mis Reservas mientras la reserva esté pendiente y la estadía no haya terminado. Una reserva cancelada nunca se confirma por un pago tardío. El token de Mercado Pago (`MP_ACCESS_TOKEN`) solo existe en el servidor.

---

## 8. Endpoints de la API

Base: `/api`. **Acceso:** Público · Sesión (cualquier usuario logueado) · Admin.

### Usuarios — `/api/usuarios`

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| POST | `/registro` | Público | Crea una cuenta de cliente |
| POST | `/verificar` | Público | Verifica la cuenta con el código de 6 dígitos |
| POST | `/reenviar-codigo` | Público | Envía un nuevo código de verificación |
| POST | `/login` | Público | Inicia sesión y deja la cookie `token` |
| POST | `/logout` | Público | Borra la cookie de sesión |
| GET | `/perfil` | Sesión | Datos del usuario logueado |
| GET | `/` | Admin | Lista usuarios con búsqueda y paginación |
| PUT | `/:id` | Admin | Edita nombre, email, teléfono, rol y estado |
| PATCH | `/:id/estado` | Admin | Suspende o reactiva una cuenta |
| DELETE | `/:id` | Admin | Elimina un usuario |

### Habitaciones — `/api/habitaciones`

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| GET | `/` | Público | Catálogo con filtros `termino`, `tipo`, `disponible`, `fechaEntrada`, `fechaSalida`, `pagina` y `limite` |
| GET | `/:id` | Público | Detalle de la habitación y sus fechas reservadas |
| POST | `/` | Admin | Crea una habitación (`multipart/form-data` con foto) |
| PUT | `/:id` | Admin | Edita una habitación (foto opcional) |
| DELETE | `/:id` | Admin | Elimina una habitación sin reservas activas |

### Reservas — `/api/reservas`

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| POST | `/` | Sesión (cliente) | Crea una reserva en estado `pendiente` |
| GET | `/mis-reservas` | Sesión | Historial del usuario logueado |
| GET | `/` | Admin | Todas las reservas, con filtro por `estado` |
| PATCH | `/:id/estado` | Sesión | El cliente cancela la suya; el admin cambia cualquier estado |
| DELETE | `/:id` | Admin | Elimina una reserva |
| POST | `/:id/pago` | Sesión (dueño) | Crea la preferencia de Mercado Pago y devuelve `urlPago` |
| POST | `/:id/pago/verificar` | Sesión (dueño o admin) | Consulta el pago en Mercado Pago y actualiza la reserva |
| POST | `/pago/webhook` | Público (Mercado Pago) | Recibe las notificaciones de pago |

### Contacto y estado

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| POST | `/api/contacto` | Público | Envía una consulta |
| GET | `/api/contacto` | Admin | Lista las consultas recibidas |
| GET | `/api/health` | Público | Comprueba que la API esté activa |

---

## 9. Validaciones y manejo de errores

Los datos se validan en tres capas:

1. **Frontend:** atributos HTML5 y `react-hook-form`, con mensajes por campo y checklist visual de la contraseña al registrarse.
2. **Backend:** `express-validator` en cada ruta (`src/middleware/validar*.js`) y Multer para la foto. `validarID` rechaza ids de MongoDB mal formados con 400.
3. **Base de datos:** reglas de los esquemas de Mongoose (`required`, `min`, `max`, `enum`, `unique`, validadores propios).

### Contrato de errores

Todos los errores tienen la misma forma:

```json
{
  "codigo": 409,
  "titulo": "Conflicto de datos (409)",
  "mensaje": "Ya existe una reserva entre 20/12/2026 y 22/12/2026.",
  "solucion": "Selecciona otras fechas que no se superpongan o elige otra habitación.",
  "detalles": [ { "campo": "...", "mensaje": "..." } ]
}
```

`detalles` aparece solo en los errores de validación. En el frontend, `extraerErrorHttp` lee esta respuesta y `AlertaErrorHttp` muestra el código, el motivo y qué hacer para resolverlo.

| Código | Cuándo se usa |
| :--- | :--- |
| 200 / 201 | Consulta correcta / recurso creado |
| 400 | Datos inválidos, id mal formado, fechas fuera de temporada, foto inválida |
| 401 | Sin sesión, token vencido o credenciales incorrectas |
| 403 | Sin permiso: rol insuficiente, cuenta suspendida o reserva ajena |
| 404 | Recurso inexistente o ruta desconocida de la API |
| 409 | Fechas superpuestas, número de habitación o email repetido, habitación con reservas activas |
| 500 | Error inesperado del servidor o de un servicio externo |

**Error 404 real:** cualquier ruta inexistente bajo `/api` devuelve un 404 con el contrato anterior. En el frontend, la ruta `*` muestra la página `Error404`, que consulta ese 404 del backend y muestra su mensaje.

---

## 10. Frontend: rutas y pantallas

| Ruta | Pantalla | Acceso |
| :--- | :--- | :--- |
| `/` | Inicio | Público |
| `/habitaciones` | Catálogo filtrable por tipo, fechas libres y precio | Público |
| `/habitaciones/:id` | Detalle: carrusel, plano SVG, calendario y formulario de reserva | Público (reservar requiere sesión) |
| `/galeria` | Galería interactiva | Público |
| `/quienes-somos` | Quiénes somos | Público |
| `/contacto` | Formulario de contacto | Público |
| `/login` · `/registro` · `/verificar-cuenta` | Autenticación | Público |
| `/mis-reservas` | Historial, cancelación y pago de reservas | Cliente |
| `/administrador` | Panel con pestañas de habitaciones, usuarios y reservas | Admin |
| `/administrador/habitaciones/crear` · `/editar/:id` | Formulario de habitación con foto y servicios | Admin |
| `*` | Error 404 | Público |

**Organización del código:** `components/common` (menú, footer, spinner y alerta HTTP), `components/pages` (una página por ruta), `components/routes` (protectores por rol) y `helpers` (`api.js`, `queries.js` con todas las llamadas a la API y `validaciones.js`).

---

## 11. Manual de uso

### Visitante

1. En **Habitaciones**, elegir tipo y fechas de entrada y salida: el catálogo muestra solo las habitaciones libres en ese rango.
2. Entrar al detalle para ver fotos, plano, servicios y las fechas ya ocupadas.
3. Para reservar, crear una cuenta en **Registro** (o iniciar sesión).

### Cliente

1. En el detalle de la habitación, elegir fechas y huéspedes. Se ve el total calculado antes de confirmar.
2. Al confirmar, la reserva queda **pendiente** y aparece el aviso para **Pagar con Mercado Pago** o **Pagar más tarde**.
3. En el checkout de Mercado Pago, pagar con la cuenta compradora de prueba y una tarjeta de prueba (titular `APRO` para un pago aprobado).
4. Al volver, **Mis Reservas** verifica el pago y la reserva pasa a **confirmada** con la marca "Pagada con Mercado Pago".
5. Desde Mis Reservas también se puede pagar una reserva pendiente o cancelar una reserva cuya estadía no terminó.

### Administrador

1. Iniciar sesión con la cuenta de administrador: el menú muestra el acceso al **Panel**.
2. **Habitaciones:** crear, editar (foto, servicios, precio, disponibilidad y temporada) o eliminar.
3. **Usuarios:** editar datos y rol, suspender, reactivar o eliminar cuentas.
4. **Reservas:** ver todas, cambiar su estado (pendiente, confirmada o cancelada) o eliminarlas.
5. **Consultas de contacto:** quedan guardadas en la base y se consultan con `GET /api/contacto` (solo admin).

Las cuentas de demostración (administrador y cliente) se crean con el seed; sus datos están en `backend/src/database/seed.js` y en el README del backend.

---

## 12. Instalación local

**Backend** (Node.js 20 o superior):

```bash
git clone https://github.com/francotrivio321/Hotelrolling_backend.git
cd Hotelrolling_backend
npm install
cp .env.example .env      # completar las variables
npm run seed              # carga habitaciones y usuarios de demo
npm run dev               # http://localhost:3001
```

Sin MongoDB se puede usar `npm run dev:demo`: levanta la API con una base en memoria y datos de demo.

**Frontend** (pnpm):

```bash
git clone https://github.com/francotrivio321/Hotelrolling_frontend.git
cd Hotelrolling_frontend
pnpm install
cp .env.example .env      # VITE_API_URL=http://localhost:3001/api
pnpm dev                  # http://localhost:5173
```

---

## 13. Despliegue y variables de entorno

| Variable | Dónde | Para qué |
| :--- | :--- | :--- |
| `PORT` | Backend | Puerto del servidor (Render lo asigna) |
| `MONGO_URI` | Backend | Conexión a MongoDB Atlas |
| `JWT_SECRET` | Backend | Firma de los tokens de sesión |
| `NODE_ENV` | Backend | `produccion` activa la cookie `secure` y `sameSite: none` |
| `CORS_ORIGINS` | Backend | Orígenes permitidos, separados por coma (incluye la URL de Vercel) |
| `REQUIRE_EMAIL_VERIFICATION` · `SMTP_*` | Backend | Verificación de cuenta por correo (opcional) |
| `CLOUDINARY_*` | Backend | Subida de fotos de habitaciones |
| `MP_ACCESS_TOKEN` | Backend | Access token de la cuenta vendedora de prueba de Mercado Pago |
| `FRONTEND_URL` | Backend | URL del frontend a la que vuelve Mercado Pago después del pago |
| `VITE_API_URL` | Frontend | URL base de la API en local (en Vercel se usa `/api`) |

- **Backend en Render:** Web Service con `npm install` y `npm start`, y las variables cargadas en el panel de Render.
- **Frontend en Vercel:** build `pnpm build`, carpeta `dist`. `vercel.json` reenvía `/api` y `/uploads` a Render (proxy) y el resto de las rutas a `index.html` para que funcione el ruteo de la SPA.
- **Ramas:** `main` (entrega), `dev` (integración) y una rama `feature/Cxx-...` por card, con Pull Request a `dev`.

---

## 14. Pruebas

- **Colección de Postman:** `backend/docs/RollingHotel.postman_collection.json`. Se importa en Postman y se ejecuta completa con el Collection Runner; la variable `baseUrl` apunta a `http://localhost:3001/api` o a la API de Render. Cubre autenticación, habitaciones, reservas (incluido el 409), contacto y administración, con 105 tests que comprueban los códigos 200, 201, 400, 401, 403, 404 y 409, y limpia los datos que crea.
- **Pago:** probado de punta a punta en modo prueba con las cuentas de prueba de Mercado Pago Developers: reserva pendiente, pago aprobado y confirmación automática de la reserva.
- **Responsive:** las pantallas se revisaron en escritorio, tablet y celular.
