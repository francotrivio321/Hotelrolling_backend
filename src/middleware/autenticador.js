import jwt from "jsonwebtoken";
import Usuario from "../models/usuario.js";
import { enviarError } from "../utils/respuestasHttp.js";

// Verifica el token JWT guardado en la cookie httpOnly y bloquea cuentas suspendidas
export const autenticador = async (req, res, next) => {
  try {
    const token = req.cookies?.token;
    if (!token) {
      return enviarError(
        res,
        401,
        "Acceso no autorizado: falta iniciar sesión.",
        "Inicia sesión con tu correo y contraseña."
      );
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const usuario = await Usuario.findById(payload.id).select(
      "_id rol estado nombre email"
    );

    if (!usuario) {
      return enviarError(
        res,
        401,
        "La cuenta asociada a esta sesión ya no existe.",
        "Inicia sesión con una cuenta válida."
      );
    }
    if (usuario.estado === "suspendido") {
      return enviarError(
        res,
        403,
        "Tu cuenta se encuentra suspendida.",
        "Contacta al administrador desde la sección Contacto."
      );
    }

    req.user = {
      id: usuario._id.toString(),
      rol: usuario.rol,
      nombre: usuario.nombre,
      email: usuario.email,
    };
    next();
  } catch {
    return enviarError(
      res,
      401,
      "Tu sesión expiró o el token es inválido.",
      "Vuelve a iniciar sesión para continuar."
    );
  }
};

// Verifica que el usuario autenticado tenga rol de administrador
export const esAdmin = (req, res, next) => {
  if (!req.user || req.user.rol !== "admin") {
    return enviarError(
      res,
      403,
      "Acceso denegado: se requiere rol de administrador.",
      "Ingresa con una cuenta de administrador."
    );
  }
  next();
};
