import { Router } from "express";
import {
  actualizarEstadoReserva,
  crearReserva,
  eliminarReserva,
  iniciarPagoReserva,
  listarTodasLasReservas,
  obtenerMisReservas,
  recibirNotificacionPago,
  verificarPagoReserva,
} from "../controllers/reservas.controllers.js";
import { autenticador, esAdmin } from "../middleware/autenticador.js";
import { validarID } from "../middleware/validarHabitacion.js";
import { reglasCrearReserva, reglasEstadoReserva } from "../middleware/validarReserva.js";

const router = Router();

// Reservas del usuario autenticado
router.get("/mis-reservas", autenticador, obtenerMisReservas);
router.post("/", [autenticador, reglasCrearReserva], crearReserva);

// Gestión global de reservas (Administrador)
router.get("/", [autenticador, esAdmin], listarTodasLasReservas);

// Cambiar estado (admin o cancelación por dueño) y eliminar (admin)
router.patch(
  "/:id/estado",
  [autenticador, validarID, reglasEstadoReserva],
  actualizarEstadoReserva
);
router.delete("/:id", [autenticador, esAdmin, validarID], eliminarReserva);

// Pago con Mercado Pago: el webhook es público porque lo llama Mercado Pago, no el navegador
router.post("/pago/webhook", recibirNotificacionPago);
router.post("/:id/pago", [autenticador, validarID], iniciarPagoReserva);
router.post("/:id/pago/verificar", [autenticador, validarID], verificarPagoReserva);

export default router;
