import Habitacion from "../models/habitacion.js";
import Reserva from "../models/reserva.js";
import { enviarError } from "../utils/respuestasHttp.js";

const MS_POR_DIA = 24 * 60 * 60 * 1000;

const soloFechaUTC = (fecha) => {
  const d = new Date(fecha);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

const fechaTexto = (fecha) =>
  new Date(fecha).toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  });

// Busca otra reserva activa de la misma habitación que se superponga con el rango (el día de salida queda libre)
const buscarCruce = (habitacionId, entrada, salida, filtroExtra = {}) =>
  Reserva.findOne({
    ...filtroExtra,
    habitacion: habitacionId,
    estado: { $ne: "cancelada" },
    fechaEntrada: { $lt: salida },
    fechaSalida: { $gt: entrada },
  });

const avisoCruce = (conflicto) =>
  `Ya existe una reserva entre ${fechaTexto(conflicto.fechaEntrada)} y ${fechaTexto(conflicto.fechaSalida)}.`;

export const crearReserva = async (req, res) => {
  try {
    if (req.user.rol === "admin") {
      return enviarError(
        res,
        403,
        "Las cuentas de administrador no pueden reservar.",
        "Inicia sesión con una cuenta de cliente."
      );
    }

    const { habitacionId, fechaEntrada, fechaSalida, huespedes, comentarios } = req.body;
    const habitacion = await Habitacion.findById(habitacionId);

    if (!habitacion) {
      return enviarError(res, 404, "La habitación no existe.", "Elige otra habitación del catálogo.");
    }
    if (!habitacion.disponible) {
      return enviarError(
        res,
        400,
        "Esta habitación no está habilitada actualmente.",
        "Elige otra habitación del catálogo."
      );
    }
    if (Number(huespedes) > habitacion.capacidad) {
      return enviarError(
        res,
        400,
        `La habitación admite hasta ${habitacion.capacidad} huésped(es).`,
        "Reduce los huéspedes o elige una habitación más grande."
      );
    }

    const entrada = soloFechaUTC(fechaEntrada);
    const salida = soloFechaUTC(fechaSalida);
    const inicioDisp = soloFechaUTC(habitacion.fechaInicioDisponible);
    const finDisp = soloFechaUTC(habitacion.fechaFinDisponible);

    if (entrada < inicioDisp || salida > finDisp) {
      return enviarError(
        res,
        400,
        `Habitación habilitada entre ${fechaTexto(inicioDisp)} y ${fechaTexto(finDisp)}.`,
        "Elige fechas dentro del período disponible."
      );
    }

    const conflicto = await buscarCruce(habitacion._id, entrada, salida);
    if (conflicto) {
      return enviarError(
        res,
        409,
        avisoCruce(conflicto),
        "Selecciona otras fechas que no se superpongan o elige otra habitación."
      );
    }

    // Noches y total se calculan en el servidor: no se confía en lo que mande el cliente
    const noches = Math.round((salida - entrada) / MS_POR_DIA);
    const precioTotal = noches * habitacion.precio;

    const nueva = await Reserva.create({
      usuario: req.user.id,
      habitacion: habitacion._id,
      fechaEntrada: entrada,
      fechaSalida: salida,
      huespedes: Number(huespedes),
      noches,
      precioTotal,
      estado: "confirmada",
      comentarios: String(comentarios ?? "").trim(),
    });

    // Si dos pedidos simultáneos pasaron el control, se queda la reserva creada primero
    const anterior = await buscarCruce(habitacion._id, entrada, salida, { _id: { $lt: nueva._id } });
    if (anterior) {
      await Reserva.deleteOne({ _id: nueva._id });
      return enviarError(
        res,
        409,
        avisoCruce(anterior),
        "Selecciona otras fechas que no se superpongan o elige otra habitación."
      );
    }

    const reserva = await Reserva.findById(nueva._id)
      .populate("habitacion", "numero nombre tipo precio imagen")
      .populate("usuario", "nombre email");

    res.status(201).json({
      mensaje: `¡Reserva confirmada! Habitación #${habitacion.numero} por ${noches} noche(s).`,
      reserva,
    });
  } catch (error) {
    console.error("Error en crearReserva:", error.message);
    return enviarError(res, 500, "No se pudo procesar tu reserva.", "Intenta nuevamente en unos minutos.");
  }
};
