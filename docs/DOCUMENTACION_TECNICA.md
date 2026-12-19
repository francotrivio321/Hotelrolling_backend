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
- **Comunicación:** el frontend usa una única instancia de Axios (`src/helpers/api.js`) con `withCredentials: true`, así el navegador envía la cookie de sesión en cada pedido. La URL base sale de `VITE_API_URL`.
- **Backend en capas:** `routes` → `middleware` (autenticación, rol, validaciones, Multer) → `controllers` → `models` (Mongoose). Las utilidades comunes están en `src/utils` (respuestas HTTP, correo, subida de imágenes y Mercado Pago).

### Producción

| Componente | URL |
| :--- | :--- |
| Frontend (Vercel) | https://hotelrolling-frontend.vercel.app |
| API (Render) | https://hotelrolling-backend.onrender.com/api |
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
- **Sesión con JWT en cookie `httpOnly`:** al iniciar sesión, el servidor firma un token con el id y el rol del usuario (vence en 24 horas) y lo guarda en la cookie `token`. JavaScript no puede leerla, lo que protege contra XSS. En producción la cookie es `secure` y `sameSite: "none"`, porque frontend y backend están en dominios distintos.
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
