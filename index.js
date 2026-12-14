import Server from "./src/server/config.js";
import router from "./src/routes/index.routes.js";
import { enviarError } from "./src/utils/respuestasHttp.js";

const server = new Server();

// Rutas principales de la API
server.app.use("/api", router);

// Error 404 proveniente del backend para cualquier ruta inexistente bajo /api
server.app.use("/api", (req, res) => {
  return enviarError(
    res,
    404,
    `La ruta solicitada (${req.method} ${req.originalUrl}) no existe en la API.`,
    "Verifica la URL o vuelve al inicio para navegar por las secciones disponibles."
  );
});

// Manejador global de errores inesperados (500)
server.app.use((err, _req, res, _next) => {
  console.error("Error no controlado:", err.message);
  return enviarError(
    res,
    500,
    "Ocurrió un error interno en el servidor.",
    "Intenta nuevamente en unos segundos."
  );
});

server.listen();
