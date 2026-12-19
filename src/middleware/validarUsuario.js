import { body } from "express-validator";
import resultadoValidacion from "./resultadoValidacion.js";

const REGEX_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,18}$/;
const OPCIONES_EMAIL = {
  gmail_remove_dots: false,
  gmail_remove_subaddress: false,
};

export const reglasRegistro = [
  body("nombre")
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage("El nombre debe tener entre 3 y 100 caracteres"),
  body("email")
    .trim()
    .isEmail()
    .withMessage("Ingresa un correo electrónico válido")
    .normalizeEmail(OPCIONES_EMAIL),
  body("password")
    .trim()
    .matches(REGEX_PASSWORD)
    .withMessage(
      "La contraseña debe tener 8-18 caracteres, mayúscula, minúscula, número y símbolo"
    ),
  body("telefono")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 30 })
    .withMessage("Teléfono máximo 30 caracteres"),
  resultadoValidacion,
];

export const reglasLogin = [
  body("email")
    .trim()
    .isEmail()
    .withMessage("Ingresa un correo electrónico válido")
    .normalizeEmail(OPCIONES_EMAIL),
  body("password").notEmpty().withMessage("Debes ingresar tu contraseña"),
  resultadoValidacion,
];

export const reglasVerificarCodigo = [
  body("email")
    .trim()
    .isEmail()
    .withMessage("Correo electrónico inválido")
    .normalizeEmail(OPCIONES_EMAIL),
  body("codigo")
    .trim()
    .isLength({ min: 6, max: 6 })
    .withMessage("El código debe tener 6 dígitos"),
  resultadoValidacion,
];

export const reglasEditarUsuarioAdmin = [
  body("nombre")
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage("El nombre debe tener entre 3 y 100 caracteres"),
  body("email")
    .trim()
    .isEmail()
    .withMessage("Correo electrónico inválido")
    .normalizeEmail(OPCIONES_EMAIL),
  body("rol")
    .isIn(["admin", "cliente"])
    .withMessage("El rol debe ser 'admin' o 'cliente'"),
  body("estado")
    .optional()
    .isIn(["activo", "suspendido"])
    .withMessage("El estado debe ser 'activo' o 'suspendido'"),
  body("telefono")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 30 })
    .withMessage("Teléfono máximo 30 caracteres"),
  resultadoValidacion,
];

export const reglasEstadoUsuario = [
  body("estado")
    .isIn(["activo", "suspendido"])
    .withMessage("El estado debe ser 'activo' o 'suspendido'"),
  resultadoValidacion,
];
