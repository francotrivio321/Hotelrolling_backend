import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { cargarDatosIniciales } from "./seed.js";

// Levanta una base MongoDB temporal en memoria para pruebas locales sin Atlas
const iniciarModoDemo = async () => {
  const mongod = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongod.getUri();
  process.env.JWT_SECRET =
    process.env.JWT_SECRET || "clave_demo_rolling_hotel_2026";
  process.env.PORT = process.env.PORT || "3002";
  process.env.CORS_ORIGINS =
    process.env.CORS_ORIGINS || "http://localhost:5173,http://localhost:5174";

  await mongoose.connect(process.env.MONGO_URI);
  await cargarDatosIniciales();
  console.info(
    "Modo demo listo: MongoDB en memoria con 2 usuarios y 6 habitaciones."
  );

  await import("../../index.js");

  const cerrar = async () => {
    await mongoose.disconnect();
    await mongod.stop();
    process.exit(0);
  };
  process.on("SIGINT", cerrar);
  process.on("SIGTERM", cerrar);
};

iniciarModoDemo().catch((err) => {
  console.error("Error en modo demo:", err.message);
  process.exit(1);
});
