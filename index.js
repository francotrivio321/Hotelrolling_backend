import Server from "./src/server/config.js";

const server = new Server();

// Verificación base de estado del servidor
server.app.get("/api/health", (_req, res) => {
  return res.status(200).json({
    ok: true,
    mensaje: "API Rolling Grand Hotel operativa.",
  });
});

// Error 404 estructurado para cualquier ruta inexistente bajo /api
server.app.use("/api", (req, res) => {
  return res.status(404).json({
    codigo: 404,
    titulo: "Recurso no encontrado (404)",
    mensaje: `La ruta solicitada (${req.method} ${req.originalUrl}) no existe en la API.`,
    solucion:
      "Verifica la URL o vuelve al inicio para navegar por las secciones disponibles.",
  });
});

// Manejador global de errores inesperados (500)
server.app.use((err, _req, res, _next) => {
  console.error("Error no controlado:", err.message);
  return res.status(500).json({
    codigo: 500,
    titulo: "Error interno del servidor (500)",
    mensaje: "Ocurrió un error interno en el servidor.",
    solucion: "Intenta nuevamente en unos segundos.",
  });
});

server.listen();
