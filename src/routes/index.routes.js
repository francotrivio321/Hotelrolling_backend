import { Router } from "express";
import usuariosRouter from "./usuarios.routes.js";
import habitacionesRouter from "./habitaciones.routes.js";
import reservasRouter from "./reservas.routes.js";
import contactoRouter from "./contacto.routes.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.status(200).json({ ok: true, mensaje: "API Rolling Grand Hotel operativa" });
});

router.use("/usuarios", usuariosRouter);
router.use("/habitaciones", habitacionesRouter);
router.use("/reservas", reservasRouter);
router.use("/contacto", contactoRouter);

export default router;
