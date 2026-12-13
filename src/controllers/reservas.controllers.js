import Habitacion from "../models/habitacion.js";
import Reserva, { ESTADOS_RESERVA } from "../models/reserva.js";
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

// Fecha de hoy en Argentina, igual que el validador de reservas (C06)
const hoyArgentina = () =>
  new Date(
    `${new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" })}T00:00:00.000Z`
  );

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

export const obtenerMisReservas = async (req, res) => {
  try {
    const reservas = await Reserva.find({ usuario: req.user.id })
      .populate("habitacion", "numero nombre tipo precio imagen capacidad")
      .sort({ createdAt: -1 });
    res.status(200).json({ reservas });
  } catch (error) {
    console.error("Error en obtenerMisReservas:", error.message);
    return enviarError(res, 500, "No se pudieron cargar tus reservas.", "Intenta nuevamente en unos minutos.");
  }
};

export const listarTodasLasReservas = async (req, res) => {
  try {
    const { estado = "", pagina = 1, limite = 20 } = req.query;
    const pag = Math.max(1, parseInt(pagina, 10) || 1);
    const lim = Math.min(100, Math.max(1, parseInt(limite, 10) || 20));
    // Solo filtra por un estado conocido; "Todas" o un valor vacío listan todo
    const filtro = ESTADOS_RESERVA.includes(estado) ? { estado } : {};

    const [reservas, totalReservas] = await Promise.all([
      Reserva.find(filtro)
        .populate("usuario", "nombre email estado")
        .populate("habitacion", "numero nombre tipo precio imagen")
        .sort({ createdAt: -1 })
        .skip((pag - 1) * lim)
        .limit(lim),
      Reserva.countDocuments(filtro),
    ]);

    res.status(200).json({
      reservas,
      totalReservas,
      paginaActual: pag,
      totalPaginas: Math.ceil(totalReservas / lim) || 1,
    });
  } catch (error) {
    console.error("Error en listarTodasLasReservas:", error.message);
    return enviarError(res, 500, "No se pudieron cargar las reservas.", "Intenta nuevamente en unos minutos.");
  }
};

export const actualizarEstadoReserva = async (req, res) => {
  try {
    const { id } = req.params;
    const { estado } = req.body;
    const reserva = await Reserva.findById(id);

    if (!reserva) return enviarError(res, 404, "La reserva no existe.", "Actualiza el listado de reservas.");

    // El administrador cambia cualquier estado; el cliente solo puede cancelar sus propias reservas
    const esAdmin = req.user.rol === "admin";
    const esDuenio = reserva.usuario.toString() === req.user.id;
    if (!esAdmin && (!esDuenio || estado !== "cancelada")) {
      return enviarError(
        res,
        403,
        "No tienes permiso para modificar esta reserva.",
        "Solo puedes cancelar tus propias reservas."
      );
    }
    if (!esAdmin && reserva.fechaSalida <= hoyArgentina()) {
      return enviarError(
        res,
        400,
        "Esta estadía ya finalizó y no se puede cancelar.",
        "Si necesitas ayuda, comunícate desde la sección Contacto."
      );
    }

    // Reactivar una reserva cancelada exige que la habitación siga existiendo y que las fechas sigan libres
    if (reserva.estado === "cancelada" && estado !== "cancelada") {
      const habitacion = await Habitacion.exists({ _id: reserva.habitacion });
      if (!habitacion) {
        return enviarError(
          res,
          409,
          "La habitación de esta reserva ya no existe.",
          "Mantén la reserva cancelada y crea una nueva."
        );
      }
      const conflicto = await buscarCruce(reserva.habitacion, reserva.fechaEntrada, reserva.fechaSalida, {
        _id: { $ne: reserva._id },
      });
      if (conflicto) {
        return enviarError(
          res,
          409,
          `Esas fechas ya fueron ocupadas. ${avisoCruce(conflicto)}`,
          "Mantén la reserva cancelada."
        );
      }
    }

    reserva.estado = estado;
    await reserva.save();

    const actualizada = await Reserva.findById(id)
      .populate("usuario", "nombre email")
      .populate("habitacion", "numero nombre tipo precio imagen");

    res.status(200).json({ mensaje: `Estado actualizado a "${estado}".`, reserva: actualizada });
  } catch (error) {
    console.error("Error en actualizarEstadoReserva:", error.message);
    return enviarError(res, 500, "Error al actualizar la reserva.", "Intenta nuevamente en unos minutos.");
  }
};

export const eliminarReserva = async (req, res) => {
  try {
    const borrada = await Reserva.findByIdAndDelete(req.params.id);
    if (!borrada) return enviarError(res, 404, "La reserva no existe.", "Actualiza el listado de reservas.");
    res.status(200).json({ mensaje: "Reserva eliminada correctamente." });
  } catch (error) {
    console.error("Error en eliminarReserva:", error.message);
    return enviarError(res, 500, "No se pudo eliminar la reserva.", "Intenta nuevamente en unos minutos.");
  }
};
