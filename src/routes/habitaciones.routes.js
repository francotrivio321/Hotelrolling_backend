import { Router } from "express";
import {
  borrarHabitacion,
  crearHabitacion,
  editarHabitacion,
  listarHabitaciones,
  obtenerHabitacionPorId,
} from "../controllers/habitaciones.controllers.js";
import { autenticador, esAdmin } from "../middleware/autenticador.js";
import { manejarErroresMulter, subirImagen } from "../middleware/multer.js";
import { reglasHabitacion, validarID } from "../middleware/validarHabitacion.js";

const router = Router();

// ORDEN OBLIGATORIO: 1) Auth/Rol -> 2) Multer (parsea form-data) -> 3) Errores Multer -> 4) express-validator
router
  .route("/")
  .get(listarHabitaciones)
  .post(
    [autenticador, esAdmin, subirImagen, manejarErroresMulter, reglasHabitacion],
    crearHabitacion
  );

router
  .route("/:id")
  .get(validarID, obtenerHabitacionPorId)
  .put(
    [autenticador, esAdmin, validarID, subirImagen, manejarErroresMulter, reglasHabitacion],
    editarHabitacion
  )
  .delete([autenticador, esAdmin, validarID], borrarHabitacion);

export default router;
