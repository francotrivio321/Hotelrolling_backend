import Contacto from "../models/contacto.js";
import { enviarError } from "../utils/respuestasHttp.js";

export const crearMensajeContacto = async (req, res) => {
  try {
    const { nombre, email, asunto, mensaje } = req.body;
    const contacto = await Contacto.create({
      nombre: nombre.trim(),
      email: email.toLowerCase().trim(),
      asunto: asunto.trim(),
      mensaje: mensaje.trim(),
    });
    res.status(201).json({
      mensaje: "Recibimos tu consulta y te responderemos pronto.",
      contacto,
    });
  } catch (error) {
    console.error("Error en crearMensajeContacto:", error.message);
    return enviarError(res, 500, "No pudimos enviar tu consulta.");
  }
};

export const listarMensajesContacto = async (_req, res) => {
  try {
    const mensajes = await Contacto.find().sort({ createdAt: -1 });
    res.status(200).json({ mensajes });
  } catch (error) {
    console.error("Error en listarMensajesContacto:", error.message);
    return enviarError(res, 500, "No se pudieron cargar los mensajes.");
  }
};
