import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import Usuario from "../models/usuario.js";
import Reserva from "../models/reserva.js";
import { enviarCorreo, smtpConfigurado } from "../utils/mailer.js";
import { enviarError } from "../utils/respuestasHttp.js";

const CAMPOS_OCULTOS = "-password -verificationCode -verificationExpires";

// Configuración de la cookie httpOnly donde se guarda el JWT
const opcionesCookie = () => {
  const esProduccion = process.env.NODE_ENV === "produccion";
  return {
    httpOnly: true,
    secure: esProduccion,
    sameSite: esProduccion ? "none" : "lax",
    maxAge: 24 * 60 * 60 * 1000,
  };
};

const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const registrarUsuario = async (req, res) => {
  try {
    const { nombre, email, password, telefono = "" } = req.body;
    const emailLimpio = email.toLowerCase().trim();

    if (await Usuario.findOne({ email: emailLimpio })) {
      return enviarError(
        res,
        409,
        "Ya existe una cuenta con ese correo electrónico.",
        "Inicia sesión o usa otro correo."
      );
    }

    const requiereVerificacion =
      process.env.REQUIRE_EMAIL_VERIFICATION === "true" && smtpConfigurado();
    const codigo = requiereVerificacion
      ? Math.floor(100000 + Math.random() * 900000).toString()
      : undefined;

    // La contraseña se encripta automáticamente con bcrypt en el hook pre("save") del modelo
    const nuevoUsuario = await Usuario.create({
      nombre,
      email: emailLimpio,
      password,
      telefono,
      rol: "cliente",
      estado: "activo",
      isVerified: !requiereVerificacion,
      ...(requiereVerificacion && {
        verificationCode: codigo,
        verificationExpires: new Date(Date.now() + 15 * 60 * 1000),
      }),
    });

    if (requiereVerificacion) {
      await enviarCorreo({
        to: nuevoUsuario.email,
        subject: "Código de verificación — Rolling Grand Hotel",
        html: `<h2>Bienvenido/a, ${nuevoUsuario.nombre}</h2><p>Tu código es: <strong>${codigo}</strong></p>`,
      });
    }

    res.status(201).json({
      mensaje: requiereVerificacion
        ? "Usuario registrado. Revisa tu correo para verificar tu cuenta."
        : "Cuenta creada con éxito. Ya puedes iniciar sesión.",
      requiereVerificacion,
      usuario: {
        _id: nuevoUsuario._id,
        nombre: nuevoUsuario.nombre,
        email: nuevoUsuario.email,
        rol: nuevoUsuario.rol,
      },
    });
  } catch (error) {
    console.error("Error en registrarUsuario:", error.message);
    return enviarError(
      res,
      500,
      "No se pudo completar el registro.",
      "Intenta nuevamente en unos segundos."
    );
  }
};

export const verificarRegistro = async (req, res) => {
  try {
    const { email, codigo } = req.body;
    const usuario = await Usuario.findOne({ email: email.toLowerCase().trim() });

    if (!usuario) {
      return enviarError(
        res,
        404,
        "Usuario no encontrado.",
        "Verifica el correo ingresado."
      );
    }
    if (usuario.isVerified) {
      return enviarError(
        res,
        400,
        "Esta cuenta ya fue verificada.",
        "Puedes iniciar sesión directamente."
      );
    }
    if (!usuario.verificationExpires || new Date() > usuario.verificationExpires) {
      return enviarError(
        res,
        400,
        "El código expiró.",
        "Solicita un nuevo código desde el formulario."
      );
    }
    if (usuario.verificationCode !== codigo) {
      return enviarError(
        res,
        400,
        "El código ingresado es incorrecto.",
        "Revisa tu correo e ingresa los 6 dígitos."
      );
    }

    await Usuario.findByIdAndUpdate(usuario._id, {
      $set: { isVerified: true },
      $unset: { verificationCode: 1, verificationExpires: 1 },
    });
    res.status(200).json({
      mensaje: "Cuenta verificada con éxito. Ya puedes iniciar sesión.",
    });
  } catch (error) {
    console.error("Error en verificarRegistro:", error.message);
    return enviarError(res, 500, "Error al verificar la cuenta.");
  }
};

export const solicitarNuevoCodigo = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return enviarError(res, 400, "Debes indicar tu correo electrónico.");
    }

    const usuario = await Usuario.findOne({ email: email.toLowerCase().trim() });
    if (!usuario) {
      return enviarError(res, 404, "No existe una cuenta con ese correo.");
    }
    if (usuario.isVerified) {
      return enviarError(res, 400, "La cuenta ya está verificada.");
    }

    const codigo = Math.floor(100000 + Math.random() * 900000).toString();
    await Usuario.findByIdAndUpdate(usuario._id, {
      $set: {
        verificationCode: codigo,
        verificationExpires: new Date(Date.now() + 15 * 60 * 1000),
      },
    });
    await enviarCorreo({
      to: usuario.email,
      subject: "Nuevo código — Rolling Grand Hotel",
      html: `<h2>Hola, ${usuario.nombre}</h2><p>Tu nuevo código es: <strong>${codigo}</strong></p>`,
    });

    res.status(200).json({ mensaje: "Se envió un nuevo código a tu correo." });
  } catch (error) {
    console.error("Error en solicitarNuevoCodigo:", error.message);
    return enviarError(res, 500, "No se pudo reenviar el código.");
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const usuario = await Usuario.findOne({ email: email.toLowerCase().trim() });

    // Compara la contraseña ingresada contra el hash guardado con bcrypt
    const claveValida = usuario
      ? await bcrypt.compare(password, usuario.password)
      : false;
    if (!usuario || !claveValida) {
      return enviarError(
        res,
        401,
        "Correo o contraseña incorrectos.",
        "Verifica tus credenciales e intenta nuevamente."
      );
    }
    if (usuario.estado === "suspendido") {
      return enviarError(
        res,
        403,
        "Tu cuenta está suspendida por el administrador.",
        "Contacta a recepción para reactivarla."
      );
    }
    if (!usuario.isVerified) {
      return enviarError(
        res,
        403,
        "Tu cuenta aún no fue verificada.",
        "Ingresa el código de 6 dígitos enviado a tu correo."
      );
    }

    // Genera el JWT con el id y rol del usuario y lo guarda en una cookie httpOnly
    const token = jwt.sign(
      { id: usuario._id, rol: usuario.rol },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );
    res.cookie("token", token, opcionesCookie());

    res.status(200).json({
      mensaje: `Bienvenido/a, ${usuario.nombre}`,
      usuario: {
        _id: usuario._id,
        nombre: usuario.nombre,
        email: usuario.email,
        telefono: usuario.telefono,
        rol: usuario.rol,
        estado: usuario.estado,
      },
    });
  } catch (error) {
    console.error("Error en login:", error.message);
    return enviarError(res, 500, "No se pudo iniciar sesión.");
  }
};

export const logout = (_req, res) => {
  const { maxAge, ...opciones } = opcionesCookie();
  res.clearCookie("token", opciones);
  res.status(200).json({ mensaje: "Sesión cerrada correctamente." });
};

export const obtenerPerfil = async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.user.id).select(CAMPOS_OCULTOS);
    if (!usuario) return enviarError(res, 404, "Usuario no encontrado.");
    res.status(200).json({ usuario });
  } catch (error) {
    console.error("Error en obtenerPerfil:", error.message);
    return enviarError(res, 500, "Error al obtener el perfil.");
  }
};

export const listarUsuarios = async (req, res) => {
  try {
    const { termino = "", pagina = 1, limite = 20 } = req.query;
    const pag = Math.max(1, parseInt(pagina, 10) || 1);
    const lim = Math.min(100, Math.max(1, parseInt(limite, 10) || 20));

    // Excluye cuentas de administrador del listado de gestión de usuarios por seguridad
    const filtro = { rol: { $ne: "admin" } };
    if (termino.trim()) {
      const regexSeguro = escaparRegex(termino.trim());
      filtro.$or = [
        { nombre: { $regex: regexSeguro, $options: "i" } },
        { email: { $regex: regexSeguro, $options: "i" } },
      ];
    }

    const [usuarios, totalUsuarios] = await Promise.all([
      Usuario.find(filtro)
        .select(CAMPOS_OCULTOS)
        .sort({ createdAt: -1 })
        .skip((pag - 1) * lim)
        .limit(lim),
      Usuario.countDocuments(filtro),
    ]);

    res.status(200).json({
      usuarios,
      totalUsuarios,
      paginaActual: pag,
      totalPaginas: Math.ceil(totalUsuarios / lim) || 1,
    });
  } catch (error) {
    console.error("Error en listarUsuarios:", error.message);
    return enviarError(res, 500, "No se pudo obtener la lista de usuarios.");
  }
};

export const editarUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, email, rol, estado, telefono } = req.body;
    const emailLimpio = email.toLowerCase().trim();

    // Protege al administrador actual de quitarse su rol o suspenderse
    if (req.user.id === id && (rol !== "admin" || estado === "suspendido")) {
      return enviarError(
        res,
        400,
        "No puedes quitar tu propio rol de admin ni suspender tu cuenta.",
        "Mantén tu cuenta como admin activo."
      );
    }

    const duplicado = await Usuario.findOne({
      email: emailLimpio,
      _id: { $ne: id },
    });
    if (duplicado) {
      return enviarError(
        res,
        409,
        "Ese correo ya pertenece a otro usuario.",
        "Ingresa un correo diferente."
      );
    }

    const actualizado = await Usuario.findByIdAndUpdate(
      id,
      {
        nombre: nombre.trim(),
        email: emailLimpio,
        rol,
        estado,
        telefono: telefono?.trim() || "",
      },
      { new: true, runValidators: true }
    ).select(CAMPOS_OCULTOS);

    if (!actualizado) {
      return enviarError(
        res,
        404,
        "Usuario no encontrado.",
        "Actualiza la tabla de usuarios."
      );
    }
    res.status(200).json({
      mensaje: "Usuario actualizado correctamente.",
      usuario: actualizado,
    });
  } catch (error) {
    console.error("Error en editarUsuario:", error.message);
    return enviarError(res, 500, "Error al editar el usuario.");
  }
};

export const cambiarEstadoUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    const { estado } = req.body;

    if (req.user.id === id && estado === "suspendido") {
      return enviarError(
        res,
        400,
        "No puedes suspender tu propia cuenta.",
        "Solo puedes suspender otras cuentas."
      );
    }

    const actualizado = await Usuario.findByIdAndUpdate(
      id,
      { estado },
      { new: true }
    ).select(CAMPOS_OCULTOS);
    if (!actualizado) return enviarError(res, 404, "Usuario no encontrado.");

    const mensaje =
      estado === "suspendido"
        ? `La cuenta de ${actualizado.nombre} fue suspendida.`
        : `La cuenta de ${actualizado.nombre} fue reactivada.`;
    res.status(200).json({ mensaje, usuario: actualizado });
  } catch (error) {
    console.error("Error en cambiarEstadoUsuario:", error.message);
    return enviarError(res, 500, "No se pudo cambiar el estado del usuario.");
  }
};

export const borrarUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    if (req.user.id === id) {
      return enviarError(
        res,
        400,
        "No puedes eliminar tu propia cuenta de administrador.",
        "Inicia sesión con otro administrador."
      );
    }

    const borrado = await Usuario.findByIdAndDelete(id);
    if (!borrado) return enviarError(res, 404, "Usuario no encontrado.");

    // Cancela reservas activas del usuario eliminado para liberar las fechas
    await Reserva.updateMany(
      { usuario: id, estado: { $ne: "cancelada" } },
      { $set: { estado: "cancelada" } }
    );
    res.status(200).json({
      mensaje: `El usuario "${borrado.nombre}" fue eliminado correctamente.`,
    });
  } catch (error) {
    console.error("Error en borrarUsuario:", error.message);
    return enviarError(res, 500, "Error al eliminar el usuario.");
  }
};
