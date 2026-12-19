import dns from "dns";
import mongoose from "mongoose";

const conectarDB = async () => {
  if (mongoose.connection.readyState === 1 || mongoose.connection.readyState === 2) {
    return;
  }

  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.warn(
      "Aviso: MONGO_URI no está definida en el archivo .env. Configura tu conexión a MongoDB Atlas o local para operar con la base de datos."
    );
    return;
  }

  // Usa DNS público para resolver mongodb+srv:// si el router local bloquea consultas SRV
  if (uri.startsWith("mongodb+srv://")) {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  }

  try {
    await mongoose.connect(uri);
    console.info("Conexión con MongoDB establecida correctamente");
  } catch (error) {
    console.error("Error al conectar con MongoDB:", error.message);
  }
};

conectarDB();
