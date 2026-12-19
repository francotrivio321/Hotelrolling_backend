import { body } from "express-validator";
import { ESTADOS_RESERVA } from "../models/reserva.js";
import resultadoValidacion from "./resultadoValidacion.js";

const soloFechaUTC = (fecha) => {
  const d = new Date(fecha);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

// Fecha de hoy en Argentina: de 21 a 24 hs en UTC ya es el día siguiente
const hoyArgentina = () =>
  new Date(
    `${new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" })}T00:00:00.000Z`
  );

export const reglasCrearReserva = [
  body("habitacionId").isMongoId().withMessage("Debes seleccionar una habitación válida"),
  body("fechaEntrada")
    .isISO8601()
    .withMessage("Fecha de entrada inválida")
    .custom((valor) => {
      if (soloFechaUTC(valor) < hoyArgentina()) {
        throw new Error("La fecha de entrada no puede ser anterior a hoy");
      }
      return true;
    }),
  body("fechaSalida")
    .isISO8601()
    .withMessage("Fecha de salida inválida")
    .custom((valor, { req }) => {
      if (soloFechaUTC(valor) <= soloFechaUTC(req.body.fechaEntrada)) {
        throw new Error("La fecha de salida debe ser posterior a la fecha de entrada");
      }
      return true;
    }),
  body("huespedes").isInt({ min: 1, max: 10 }).withMessage("La cantidad de huéspedes debe ser entre 1 y 10"),
  body("comentarios").optional({ values: "falsy" }).trim().isLength({ max: 300 }).withMessage("Máximo 300 caracteres"),
  resultadoValidacion,
];

export const reglasEstadoReserva = [
  body("estado").isIn(ESTADOS_RESERVA).withMessage(`Estado inválido (${ESTADOS_RESERVA.join(", ")})`),
  resultadoValidacion,
];
