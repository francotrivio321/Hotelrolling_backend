import express from "express";
import morgan from "morgan";
import cors from "cors";
import cookieParser from "cookie-parser";
import path, { dirname } from "path";
import { fileURLToPath } from "url";
import "../database/db.js";

class Server {
  constructor() {
    this.app = express();
    this.port = process.env.PORT || 3001;
    this.middlewares();
  }

  middlewares() {
    const origenesPermitidos = process.env.CORS_ORIGINS
      ? process.env.CORS_ORIGINS.split(",").map((origen) => origen.trim())
      : ["http://localhost:5173", "http://localhost:5174"];

    this.app.use(
      cors({
        origin: (origin, callback) => {
          // Permitir clientes sin origin (Postman, curl) y orígenes autorizados
          if (!origin || origenesPermitidos.includes(origin)) {
            return callback(null, true);
          }
          return callback(new Error("Origen no permitido por política CORS"));
        },
        credentials: true,
      })
    );

    this.app.use(morgan("dev"));
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));
    this.app.use(cookieParser());

    const __dirname = dirname(fileURLToPath(import.meta.url));
    this.app.use(express.static(path.join(__dirname, "../../public")));
    this.app.use("/uploads", express.static(path.join(__dirname, "../../uploads")));
  }

  listen() {
    this.app.listen(this.port, () => {
      console.info(`Servidor Rolling Hotel activo en http://localhost:${this.port}`);
    });
  }
}

export default Server;
