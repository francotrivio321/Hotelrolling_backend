import { validationResult } from "express-validator";
import { enviarError } from "../utils/respuestasHttp.js";

// Revisa si express-validator encontró errores y devuelve 400 con el detalle
const resultadoValidacion = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const lista = errors.array().map((err) => ({ campo: err.path, mensaje: err.msg }));
    return enviarError(
      res,
      400,
      lista[0].mensaje,
      "Corrige los campos indicados e intenta nuevamente.",
      lista
    );
  }
  next();
};

export default resultadoValidacion;
