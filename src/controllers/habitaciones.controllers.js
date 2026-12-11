import Habitacion from "../models/habitacion.js";
import Reserva from "../models/reserva.js";
import { enviarError } from "../utils/respuestasHttp.js";

// Escapa caracteres especiales para usar el texto del buscador dentro de una RegExp
const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const listarHabitaciones = async (req, res) => {
  try {
    const { termino = "", tipo = "", disponible, fechaEntrada, fechaSalida, pagina = 1, limite = 9 } = req.query;
    const pag = Math.max(1, parseInt(pagina, 10) || 1);
    const lim = Math.min(50, Math.max(1, parseInt(limite, 10) || 9));
    const filtro = {};

    const txt = String(termino).trim();
    if (txt) {
      const patron = { $regex: escaparRegex(txt), $options: "i" };
      filtro.$or = [
        { nombre: patron },
        { descripcion: patron },
        { tipo: patron },
        ...(Number.isInteger(Number(txt)) ? [{ numero: Number(txt) }] : []),
      ];
    }

    if (tipo && tipo !== "Todas") filtro.tipo = tipo;
    if (disponible === "true") filtro.disponible = true;
    if (disponible === "false") filtro.disponible = false;

    // Con rango de fechas: solo habitaciones habilitadas en esa temporada y sin reservas cruzadas
    if (fechaEntrada || fechaSalida) {
      const entrada = new Date(fechaEntrada);
      const salida = new Date(fechaSalida);
      if (isNaN(entrada) || isNaN(salida) || salida <= entrada) {
        return enviarError(
          res,
          400,
          "Rango de fechas inválido.",
          "Indica fecha de entrada y de salida, con la salida posterior a la entrada."
        );
      }

      const ocupadas = await Reserva.find({
        estado: { $ne: "cancelada" },
        fechaEntrada: { $lt: salida },
        fechaSalida: { $gt: entrada },
      }).distinct("habitacion");

      filtro.disponible = true;
      filtro.fechaInicioDisponible = { $lte: entrada };
      filtro.fechaFinDisponible = { $gte: salida };
      if (ocupadas.length > 0) filtro._id = { $nin: ocupadas };
    }

    // Consulta paginada y conteo total en paralelo
    const [habitaciones, cantidadHabitaciones] = await Promise.all([
      Habitacion.find(filtro).sort({ numero: 1 }).skip((pag - 1) * lim).limit(lim),
      Habitacion.countDocuments(filtro),
    ]);

    res.status(200).json({
      habitaciones,
      cantidadHabitaciones,
      paginaActual: pag,
      totalPaginas: Math.ceil(cantidadHabitaciones / lim) || 1,
    });
  } catch (error) {
    console.error("Error en listarHabitaciones:", error.message);
    return enviarError(res, 500, "No se pudo obtener el catálogo de habitaciones.");
  }
};

export const obtenerHabitacionPorId = async (req, res) => {
  try {
    const habitacion = await Habitacion.findById(req.params.id);
    if (!habitacion) {
      return enviarError(
        res,
        404,
        "La habitación solicitada no existe.",
        "Regresa al catálogo y elige otra habitación."
      );
    }

    const hoy = new Date();
    hoy.setUTCHours(0, 0, 0, 0);

    // Fechas ya reservadas desde hoy, para mostrarlas en el detalle
    const fechasReservadas = await Reserva.find({
      habitacion: habitacion._id,
      estado: { $ne: "cancelada" },
      fechaSalida: { $gte: hoy },
    })
      .select("fechaEntrada fechaSalida estado")
      .sort({ fechaEntrada: 1 });

    res.status(200).json({ habitacion, fechasReservadas });
  } catch (error) {
    console.error("Error en obtenerHabitacionPorId:", error.message);
    return enviarError(res, 500, "Error al consultar la habitación.");
  }
};
