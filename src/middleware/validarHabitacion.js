import { body, param } from "express-validator";
import Habitacion, { TIPOS_HABITACION } from "../models/habitacion.js";
import resultadoValidacion from "./resultadoValidacion.js";

const REGEX_URL_IMAGEN =
  /^(\/images\/.+\.(jpg|jpeg|png|webp|avif|svg)$|https?:\/\/((images\.unsplash\.com|images\.pexels\.com|res\.cloudinary\.com)\/.+|.+\.(jpg|jpeg|png|webp|avif|svg)(\?.*)?$))/i;

export const reglasHabitacion = [
  body("numero")
    .isInt({ min: 1, max: 9999 })
    .withMessage("El número de habitación debe estar entre 1 y 9999")
    .custom(async (valor, { req }) => {
      // Evita números de habitación duplicados (permitiendo el mismo al editar)
      const existente = await Habitacion.findOne({ numero: Number(valor) });
      if (existente && existente._id.toString() !== req.params?.id) {
        throw new Error(`Ya existe una habitación con el número ${valor}`);
      }
      return true;
    }),
  body("nombre").trim().isLength({ min: 4, max: 100 }).withMessage("El nombre debe tener entre 4 y 100 caracteres"),
  body("tipo").isIn(TIPOS_HABITACION).withMessage(`El tipo debe ser: ${TIPOS_HABITACION.join(", ")}`),
  body("precio").isFloat({ min: 50, max: 5000000 }).withMessage("El precio debe estar entre $50 y $5.000.000"),
  body("capacidad").isInt({ min: 1, max: 10 }).withMessage("La capacidad debe estar entre 1 y 10 huéspedes"),
  body("descripcion").trim().isLength({ min: 10, max: 600 }).withMessage("La descripción debe tener entre 10 y 600 caracteres"),
  body("fechaInicioDisponible").isISO8601().withMessage("Fecha de inicio de disponibilidad inválida"),
  body("fechaFinDisponible")
    .isISO8601()
    .withMessage("Fecha de fin de disponibilidad inválida")
    .custom((valor, { req }) => {
      if (new Date(valor) <= new Date(req.body.fechaInicioDisponible)) {
        throw new Error("La fecha de fin debe ser posterior a la fecha de inicio");
      }
      return true;
    }),
  body("disponible").optional().isBoolean().withMessage("La disponibilidad debe ser verdadero o falso"),
  body("imagenUrl").optional({ values: "falsy" }).trim().matches(REGEX_URL_IMAGEN).withMessage("La URL de imagen no es válida"),
  resultadoValidacion,
];

export const validarID = [
  param("id").isMongoId().withMessage("El ID proporcionado no tiene un formato válido de MongoDB"),
  resultadoValidacion,
];
