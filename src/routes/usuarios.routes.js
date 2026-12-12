import { Router } from "express";
import {
  borrarUsuario,
  cambiarEstadoUsuario,
  editarUsuario,
  listarUsuarios,
  login,
  logout,
  obtenerPerfil,
  registrarUsuario,
  solicitarNuevoCodigo,
  verificarRegistro,
} from "../controllers/usuarios.controllers.js";
import { autenticador, esAdmin } from "../middleware/autenticador.js";
import { validarID } from "../middleware/validarHabitacion.js";
import {
  reglasEditarUsuarioAdmin,
  reglasEstadoUsuario,
  reglasLogin,
  reglasRegistro,
  reglasVerificarCodigo,
} from "../middleware/validarUsuario.js";

const router = Router();

// Auth pública
router.post("/registro", reglasRegistro, registrarUsuario);
router.post("/verificar", reglasVerificarCodigo, verificarRegistro);
router.post("/reenviar-codigo", solicitarNuevoCodigo);
router.post("/login", reglasLogin, login);
router.post("/logout", logout);

// Perfil del usuario autenticado
router.get("/perfil", autenticador, obtenerPerfil);

// Gestión de usuarios (solo Administrador)
router.get("/", [autenticador, esAdmin], listarUsuarios);
router.put(
  "/:id",
  [autenticador, esAdmin, validarID, reglasEditarUsuarioAdmin],
  editarUsuario
);
router.patch(
  "/:id/estado",
  [autenticador, esAdmin, validarID, reglasEstadoUsuario],
  cambiarEstadoUsuario
);
router.delete("/:id", [autenticador, esAdmin, validarID], borrarUsuario);

export default router;
