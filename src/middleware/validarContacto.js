import { body } from "express-validator";
import resultadoValidacion from "./resultadoValidacion.js";

const OPCIONES_EMAIL = {
  gmail_remove_dots: false,
  gmail_remove_subaddress: false,
};

export const reglasContacto = [
  body("nombre")
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage("El nombre debe tener entre 3 y 100 caracteres"),
  body("email")
    .trim()
    .isEmail()
    .withMessage("Ingresa un correo electrónico válido")
    .normalizeEmail(OPCIONES_EMAIL),
  body("asunto")
    .trim()
    .isLength({ min: 4, max: 120 })
    .withMessage("El asunto debe tener entre 4 y 120 caracteres"),
  body("mensaje")
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage("El mensaje debe tener entre 10 y 1000 caracteres"),
  resultadoValidacion,
];
