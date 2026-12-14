import { Router } from "express";
import {
  crearMensajeContacto,
  listarMensajesContacto,
} from "../controllers/contacto.controllers.js";
import { autenticador, esAdmin } from "../middleware/autenticador.js";
import { reglasContacto } from "../middleware/validarContacto.js";

const router = Router();

router.post("/", reglasContacto, crearMensajeContacto);
router.get("/", [autenticador, esAdmin], listarMensajesContacto);

export default router;
