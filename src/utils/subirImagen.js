import fs from "fs/promises";
import path, { dirname } from "path";
import { fileURLToPath } from "url";
import { randomUUID } from "crypto";
import cloudinary, { cloudinaryConfigurado } from "../config/cloudinary.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.join(__dirname, "../../uploads");

const EXTENSIONES_MIME = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export const subirImagenACloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "rollingHotel" },
      (error, result) => (error ? reject(error) : resolve(result))
    );
    stream.end(buffer);
  });

/**
 * Sube la imagen a Cloudinary si está configurado; en caso contrario guarda en /uploads
 * para facilitar pruebas locales sin credenciales externas.
 */
export const procesarImagenHabitacion = async (file, req) => {
  if (cloudinaryConfigurado()) {
    const resultado = await subirImagenACloudinary(file.buffer);
    return resultado.secure_url;
  }

  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  const ext = EXTENSIONES_MIME[file.mimetype] || ".jpg";
  const nombreArchivo = `habitacion-${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;
  await fs.writeFile(path.join(UPLOADS_DIR, nombreArchivo), file.buffer);

  const protocolo = req.protocol;
  const host = req.get("host");
  return `${protocolo}://${host}/uploads/${nombreArchivo}`;
};
