import multer from "multer";
import { enviarError } from "../utils/respuestasHttp.js";

const TIPOS_PERMITIDOS = ["image/jpeg", "image/png", "image/webp"];

// Guarda el archivo temporalmente en memoria validando formato y límite de 2 MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!TIPOS_PERMITIDOS.includes(file.mimetype)) {
      return cb(new Error("Solo se permiten imágenes JPG, PNG o WebP."), false);
    }
    cb(null, true);
  },
});

export const subirImagen = upload.single("imagen");

// Captura errores de Multer (tamaño o formato) y responde 400
export const manejarErroresMulter = (err, _req, res, next) => {
  if (!err) return next();

  if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
    return enviarError(
      res,
      400,
      "La imagen supera el tamaño máximo de 2 MB.",
      "Sube una imagen más liviana (máximo 2 MB)."
    );
  }
  return enviarError(
    res,
    400,
    err.message,
    "Selecciona una imagen JPG, PNG o WebP válida de hasta 2 MB."
  );
};
